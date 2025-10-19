// Uses node-imap to maintain persistent connection and IDLE for notifications
import Imap from 'node-imap';
import { simpleParser } from 'mailparser';
import { IMAP_ACCOUNTS } from '../config';
import { log, error } from '../utils/logger';
import { indexEmail } from './elastic.service';
import { categorizeEmail, upsertVectorDoc } from './ai.service';
import { sendSlackNotification } from './slack.service';
import { triggerInterestedWebhook } from './webhook.service';
import { v4 as uuidv4 } from 'uuid';

const setupAccount = (acct: any) => {
  const imap = new Imap({
    user: acct.user,
    password: acct.password,
    host: acct.host,
    port: acct.port || 993,
    tls: acct.tls ?? true
  });

  const openInbox = (cb: (err?: any) => void) => {
    imap.openBox(acct.folder || 'INBOX', false, cb);
  };

  imap.once('ready', () => {
    log(`IMAP ready for ${acct.id}`);
    openInbox(async (err) => {
      if (err) {
        error('openInbox', err);
        return;
      }
      // fetch last 30 days on startup
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - 30);
      const searchCriteria = [['SINCE', sinceDate.toDateString()]];
      imap.search(searchCriteria, (err2, results) => {
        if (err2) return error(err2);
        if (!results || !results.length) return;
        const f = imap.fetch(results, { bodies: '', markSeen: false });
        f.on('message', (msg) => {
          let buffer = '';
          msg.on('body', (stream) => {
            stream.on('data', (chunk) => (buffer += chunk.toString('utf8')));
          });
          msg.once('end', async () => {
            const parsed = await simpleParser(buffer);
            await handleParsedMail(parsed, acct);
          });
        });
      });
    });
  });

  // listen for new mail via IDLE
  imap.on('mail', (numNewMsgs) => {
    log('New mail event', acct.id, numNewMsgs);
    // fetch the newest mail
    imap.search(['UNSEEN'], (err, results) => {
      if (err || !results || !results.length) return;
      const fetcher = imap.fetch(results, { bodies: '', markSeen: false });
      fetcher.on('message', (msg) => {
        let buffer = '';
        msg.on('body', (stream) => stream.on('data', (chunk) => (buffer += chunk.toString('utf8'))));
        msg.once('end', async () => {
          const parsed = await simpleParser(buffer);
          await handleParsedMail(parsed, acct);
        });
      });
    });
  });

  imap.on('error', (err) => {
    error('IMAP error', acct.id, err);
    setTimeout(() => {
      imap.end();
      setupAccount(acct);
    }, 5000);
  });

  imap.once('end', () => {
    log('IMAP connection ended', acct.id);
    setTimeout(() => setupAccount(acct), 5000);
  });

  imap.connect();
};

const handleParsedMail = async (parsed: any, acct: any) => {
  try {
    const id = uuidv4();
    const doc = {
      id,
      accountId: acct.id,
      folder: acct.folder || 'INBOX',
      from: parsed.from?.text || parsed.from?.value?.map((v:any)=>v.address).join(',') || '',
      to: parsed.to?.value?.map((v:any)=>v.address) || [],
      subject: parsed.subject || '(no subject)',
      date: parsed.date ? parsed.date.toISOString() : new Date().toISOString(),
      snippet: (parsed.text || '').slice(0, 400),
      body: parsed.text || parsed.html || '',
      labels: []
    };
    // index to ES
    await indexEmail(doc);
    // categorize via AI
    const label = await categorizeEmail(doc.subject, doc.body);
    doc.labels = [label];
    await indexEmail(doc); // update with labels
    // If Interested => notify Slack + webhook
    if (label.toLowerCase().includes('interested')) {
      await sendSlackNotification({ subject: doc.subject, from: doc.from, snippet: doc.snippet, id: doc.id });
      await triggerInterestedWebhook({ id: doc.id, subject: doc.subject, from: doc.from, accountId: doc.accountId });
    }
    // upsert to vector DB for RAG
    await upsertVectorDoc(id, `${doc.subject}\n\n${doc.body}`, { accountId: doc.accountId, date: doc.date });
  } catch (e) {
    error('handleParsedMail err', e);
  }
};

export const initImapSync = () => {
  for (const acct of IMAP_ACCOUNTS) {
    setupAccount(acct);
  }
};
