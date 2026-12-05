import { useState } from 'react';
import { Button } from '../../components/ui';

/** Add your own check: a command, as words (no pipes or &&), and the folder it runs in. */
export function OwnCheckAdd({ onAdd }: { onAdd: (command: string, folder: string) => void }) {
  const [command, setCommand] = useState('');
  const [folder, setFolder] = useState('');
  const ok = !!command.trim() && !/[|&;<>`$]/.test(command);
  return (
    <div className="ck-own-add">
      <span className="new-trail-label">Add your own</span>
      <div className="src-link">
        <input
          aria-label="Command"
          className="t-code"
          value={command}
          placeholder="npm run check:licenses"
          onChange={(e) => setCommand(e.target.value)}
        />
        <input
          aria-label="Folder"
          value={folder}
          placeholder="Folder (optional)"
          onChange={(e) => setFolder(e.target.value)}
        />
        <Button
          disabled={!ok}
          onClick={() => {
            onAdd(command, folder);
            setCommand('');
            setFolder('');
          }}
        >
          Add
        </Button>
      </div>
      {command && !ok && <span className="t-meta">One command as words: no pipes, &&, or redirects.</span>}
    </div>
  );
}
