import { Request, Response } from 'express';
import { searchEmails, getEmailById, updateEmailLabels } from '../services/elastic.service';
import { log } from '../utils/logger';
import { queryRAG } from '../services/ai.service';
import { sendSlackNotification } from '../services/slack.service';
import { triggerInterestedWebhook } from '../services/webhook.service';

export const searchHandler = async (req: Request, res: Response) => {
  const q = req.query.q as string || '';
  const accountId = req.query.accountId as string;
  const folder = req.query.folder as string;
  const results = await searchEmails(q, { accountId, folder });
  res.json(results);
};

export const getHandler = async (req: Request, res: Response) => {
  const id = req.params.id;
  const doc = await getEmailById(id);
  res.json(doc);
};

export const markLabelsHandler = async (req: Request, res: Response) => {
  const id = req.params.id;
  const { labels } = req.body;
  await updateEmailLabels(id, labels || []);
  // if label contains interested, notify
  if ((labels || []).some((l: string) => l.toLowerCase().includes('interested'))) {
    const doc = await getEmailById(id);
    await sendSlackNotification({ subject: doc.subject, from: doc.from, snippet: doc.snippet, id });
    await triggerInterestedWebhook({ id, subject: doc.subject });
  }
  res.json({ ok: true });
};

// suggested replies via RAG
export const suggestReplyHandler = async (req: Request, res: Response) => {
  const { id, promptOverride } = req.body;
  const doc = await getEmailById(id);
  if (!doc) return res.status(404).json({ error: 'email not found' });

  const contextDocs = await queryRAG(doc.snippet || doc.body || doc.subject, 3);
  const combined = contextDocs.join('\n---\n') + '\n\n' + (promptOverride || '');
  // call OpenAI generation
  const OpenAI = require('openai');
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.responses.create({
    model: 'gpt-4o-mini',
    input: `Use the following context and the email to draft a short reply.\nContext:\n${combined}\n\nEmail:\n${doc.body}\n\nReply:`,
    max_tokens: 200
  });
  const reply = response.output[0].content[0].text || '';
  res.json({ reply });
};
