import { Client } from '@elastic/elasticsearch';
import { ELASTIC_HOST } from '../config';
import { EmailDocument } from '../types/email';
const client = new Client({ node: ELASTIC_HOST });

const INDEX = 'emails';

export const ensureIndex = async () => {
  const exists = await client.indices.exists({ index: INDEX });
  if (!exists) {
    await client.indices.create({
      index: INDEX,
      body: {
        mappings: {
          properties: {
            accountId: { type: 'keyword' },
            folder: { type: 'keyword' },
            from: { type: 'text' },
            to: { type: 'keyword' },
            subject: { type: 'text' },
            date: { type: 'date' },
            snippet: { type: 'text' },
            body: { type: 'text' },
            labels: { type: 'keyword' }
          }
        }
      }
    });
  }
};

export const indexEmail = async (doc: EmailDocument) => {
  await client.index({ index: INDEX, id: doc.id, body: doc, refresh: true });
};

export const searchEmails = async (q: string, filters: { accountId?: string; folder?: string } = {}, from = 0, size = 20) => {
  const must: any[] = [];
  if (q) {
    must.push({
      multi_match: {
        query: q,
        fields: ['subject^3', 'body', 'snippet', 'from']
      }
    });
  } else {
    must.push({ match_all: {} });
  }
  if (filters.accountId) must.push({ term: { accountId: filters.accountId } });
  if (filters.folder) must.push({ term: { folder: filters.folder } });

  const res = await client.search({
    index: INDEX,
    from,
    size,
    body: {
      query: {
        bool: {
          must
        }
      }
    }
  });
  return res.hits.hits.map((h: any) => ({ id: h._id, ...h._source }));
};

export const getEmailById = async (id: string) => {
  try {
    const res = await client.get({ index: INDEX, id });
    return res._source;
  } catch (e) {
    return null;
  }
};

export const updateEmailLabels = async (id: string, labels: string[]) => {
  await client.update({ index: INDEX, id, body: { doc: { labels } }, refresh: true });
};
