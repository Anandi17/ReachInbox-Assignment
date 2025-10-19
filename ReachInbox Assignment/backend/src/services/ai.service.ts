import OpenAI from 'openai';
import { OPENAI_API_KEY, WEAVIATE_HOST } from '../config';
import { log } from '../utils/logger';
import axios from 'axios';

const client = new OpenAI({ apiKey: OPENAI_API_KEY });

// simple categorizer using OpenAI completions
export const categorizeEmail = async (subject: string, body: string) => {
  const prompt = `Classify this email into one of: Interested, Meeting Booked, Not Interested, Spam, Out of Office.
Subject: ${subject}
Body: ${body}
Return only the label.`;

  const res = await client.responses.create({
    model: 'gpt-4o-mini',
    input: prompt,
    max_tokens: 16,
  });
  const label = (res.output[0].content[0].text || '').trim();
  log('AI label:', label);
  return label || 'Not Interested';
};

// embeddings and RAG store to Weaviate (example)
export const upsertVectorDoc = async (id: string, text: string, meta: Record<string, any>) => {
  // Weaviate schema & object upsert via REST
  // create class "Document" beforehand or lazy-create
  const embedding = await client.embeddings.create({ model: 'text-embedding-3-large', input: text });
  const vector = embedding.data[0].embedding;

  const obj = { class: 'Document', id, vector, properties: { text, ...meta } };
  await axios.post(`${WEAVIATE_HOST}/v1/objects`, obj).catch(async (e) => {
    // if class not found, create class then push
    if (e.response && e.response.status === 400) {
      await axios.post(`${WEAVIATE_HOST}/v1/schema`, {
        class: 'Document',
        vectorizer: 'none',
        properties: [{ name: 'text', dataType: ['text'] }]
      });
      await axios.post(`${WEAVIATE_HOST}/v1/objects`, obj);
    } else {
      throw e;
    }
  });
};

// query weaviate
export const queryRAG = async (query: string, topK = 3) => {
  const emb = await client.embeddings.create({ model: 'text-embedding-3-large', input: query });
  const vector = emb.data[0].embedding;

  const resp = await axios.post(`${WEAVIATE_HOST}/v1/graphql`, {
    query: `{
      Get {
        Document(nearVector: {vector: ${JSON.stringify(vector)}, certainty: 0.7}, limit: ${topK}) {
          text
        }
      }
    }`
  });
  const results = resp.data.data.Get.Document || [];
  return results.map((r: any) => r.text);
};
