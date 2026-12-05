import type { CheckChoice } from './checkChoices';

/** One check to tick: its command, where it runs, and for the repo's own script a word on trusting it. */
export function CheckChoiceRow({ choice, onToggle }: { choice: CheckChoice; onToggle: () => void }) {
  return (
    <li>
      <label className="ck-row">
        <input type="checkbox" checked={choice.on} onChange={onToggle} />
        <code className="t-code ck-cmd">{choice.run.join(' ')}</code>
        <span className="t-meta">{choice.cwd || 'Whole repo'}</span>
      </label>
      {!choice.known && <p className="t-meta ck-own">Your own script: tick it only if you trust what it runs.</p>}
    </li>
  );
}
