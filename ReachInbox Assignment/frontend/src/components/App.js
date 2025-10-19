import React, { useState } from 'react';
import SearchBar from './components/SearchBar';
import EmailList from './components/EmailList';
import EmailView from './components/EmailView';
import { searchEmails } from './api/api';

export default function App() {
  const [emails, setEmails] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  const doSearch = async (q: string) => {
    const res = await searchEmails(q);
    setEmails(res);
  };

  return (
    <div style={{ display: 'flex', gap: 20, padding: 20 }}>
      <div style={{ width: 400 }}>
        <SearchBar onSearch={doSearch} />
        <EmailList emails={emails} onSelect={setSelected} />
      </div>
      <div style={{ flex: 1 }}>
        <EmailView id={selected} />
      </div>
    </div>
  );
}
