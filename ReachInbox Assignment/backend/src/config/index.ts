import {env.example} from '.env.example';
env.example.config();

export const PORT = process.env.PORT || 4000;
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
export const ELASTIC_HOST = process.env.ELASTIC_HOST || 'http://localhost:9200';
export const WEAVIATE_HOST = process.env.WEAVIATE_HOST || 'http://localhost:8080';
export const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';
export const INTERESTED_WEBHOOK_URL = process.env.INTERESTED_WEBHOOK_URL || '';
export const IMAP_ACCOUNTS = JSON.parse(process.env.IMAP_ACCOUNTS_JSON || '[]');
