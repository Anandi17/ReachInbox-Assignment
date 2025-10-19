import axios from 'axios';
import { SLACK_WEBHOOK_URL } from '../config';
export const sendSlackNotification = async (emailSummary: { subject: string; from: string; snippet?: string; id?: string }) => {
  if (!SLACK_WEBHOOK_URL) return;
  await axios.post(SLACK_WEBHOOK_URL, {
    text: `*New Interested Email*\n*From:* ${emailSummary.from}\n*Subject:* ${emailSummary.subject}\n${emailSummary.snippet || ''}\nID: ${emailSummary.id || ''}`
  });
};
