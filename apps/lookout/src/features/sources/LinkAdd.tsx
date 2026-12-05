import { useState } from 'react';
import { Button } from '../../components/ui';

const isWeb = (s: string) => /^https?:\/\/\S+$/i.test(s.trim());

/** Paste a link (a Linear or GitHub issue, a doc) and add it; Enter adds it too. Only http and https addresses. */
export function LinkAdd({ onAdd }: { onAdd: (url: string) => void }) {
  const [url, setUrl] = useState('');
  const add = () => {
    if (!isWeb(url)) return;
    onAdd(url.trim());
    setUrl('');
  };
  return (
    <div className="src-link">
      <input
        type="url"
        aria-label="Link"
        value={url}
        placeholder="Paste a link: Linear, GitHub, Notion, Google Docs"
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          add();
        }}
      />
      <Button disabled={!isWeb(url)} onClick={add}>
        Add link
      </Button>
    </div>
  );
}
