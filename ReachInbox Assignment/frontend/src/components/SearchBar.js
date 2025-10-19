import React, { useState } from 'react';

export default function SearchBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState('');
  return (
    <div style={{ marginBottom: 12 }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search emails" />
      <button onClick={() => onSearch(q)}>Search</button>
    </div>
  );
}
