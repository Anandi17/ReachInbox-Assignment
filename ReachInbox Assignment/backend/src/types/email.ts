export interface EmailDocument {
  id: string;
  accountId: string;
  folder: string;
  from: string;
  to: string[];
  subject: string;
  date: string; // ISO
  snippet?: string;
  body?: string;
  labels?: string[]; // e.g., Interested, Spam, etc
  raw?: string;
}
