import React from 'react';

export default function EmailList({ emails, onSelect }: { emails: any[]; onSelect: (id: string) => void }) {
  if (!emails || !emails.length) return <div>No emails</div>;
  return (
    <ul>
      {emails.map(e => (
        <li key={e.id} style={{ padding: 8, borderBottom: '1px solid #eee' }} onClick={() => onSelect(e.id)}>
          <strong>{e.subject}</strong> — {e.from} <div style={{ fontSize: 12 }}>{e.snippet}</div>
          <div style={{ fontSize: 11, color: '#666' }}>{(e.labels || []).join(', ')}</div>
        </li>
      ))}
    </ul>
  );
}
