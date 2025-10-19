import express from 'express';
import bodyParser from 'body-parser';
import emailRoutes from './routes/email.routes';
import { initImapSync } from './services/imap-sync';
import { ensureIndex } from './services/elastic.service';
import { PORT } from './config';
import { log } from './utils/logger';

const app = express();
app.use(bodyParser.json());

app.use('/api/emails', emailRoutes);

app.get('/health', (req, res) => res.json({ ok: true }));

const start = async () => {
  await ensureIndex();
  initImapSync();
  app.listen(PORT, () => {
    log(`Server started on ${PORT}`);
  });
};

start().catch((e) => {
  console.error('startup error', e);
  process.exit(1);
});
