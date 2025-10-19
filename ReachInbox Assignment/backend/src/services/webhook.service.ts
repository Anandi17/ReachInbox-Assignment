import axios from 'axios';
import { INTERESTED_WEBHOOK_URL } from '../config';
export const triggerInterestedWebhook = async (payload: any) => {
  if (!INTERESTED_WEBHOOK_URL) return;
  await axios.post(INTERESTED_WEBHOOK_URL, payload).catch((e) => {
    console.error('webhook error', e?.message);
  });
};
