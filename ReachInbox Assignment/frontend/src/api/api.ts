import axios from 'axios';
const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';
export const searchEmails = (q?: string, accountId?: string, folder?: string) =>
  axios.get(`${base}/emails/search`, { params: { q, accountId, folder } }).then(r => r.data);

export const getEmail = (id: string) => axios.get(`${base}/emails/${id}`).then(r => r.data);
export const markLabels = (id: string, labels: string[]) => axios.post(`${base}/emails/${id}/labels`, { labels }).then(r => r.data);
export const suggestReply = (id: string, promptOverride?: string) => axios.post(`${base}/emails/suggest`, { id, promptOverride }).then(r => r.data);
