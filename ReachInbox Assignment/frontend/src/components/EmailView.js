import React, { useEffect, useState } from 'react';
import { getEmail, markLabels, suggestReply } from '../api/api';

export default function EmailView({ id }: { id: string | null }) {
  const [email, setEmail] = useState<any>(null);
  const [reply, setReply] = useState('');
  useEffect(() => {
    if (!id) return setEmail(null);
    getEmail(id).then(setEmail);
  }, [id]);

  if (!id) return <div>Select an email</div>;
  if (!email) return <div>Loading...</div>;

  const onMarkInterested = async () => {
    await markLabels(id, ['Interested']);
    alert('Marked Interested');
  };

  const onSuggest = async () => {
    const res = await suggestReply(id);
    setReply(res.reply);
  };

  return (
    <div>
      <h3>{email.subject}</h3>
      <div><strong>From:</strong> {email.from}</div>
      <div style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>{email.body}</div>
      <div style={{ marginTop: 12 }}>
        <button onClick={onMarkInterested}>Mark Interested</button>
        <button onClick={onSuggest}>Suggest Reply (RAG)</button>
      </div>
      {reply && <div style={{ marginTop: 10 }}>
        <h4>Suggested Reply</h4>
        <div style={{ whiteSpace: 'pre-wrap', background: '#f7f7f7', padding: 8 }}>{reply}</div>
      </div>}
    </div>
  );
}
