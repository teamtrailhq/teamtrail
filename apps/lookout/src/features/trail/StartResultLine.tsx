import type { StartResult } from '../../lib/startInTerminal';

/** What Start the trail did: Terminal opened, or why not (the command to copy still works). */
export function StartResultLine({ result }: { result?: StartResult }) {
  if (!result) return null;
  if (result.ok)
    return (
      <p className="setup-live ok" role="status">
        ✓ Terminal opened: Claude Code is starting the trail. Stop it there with Ctrl+C.
      </p>
    );
  return <p className="vf-err">{result.text}. Paste the command in a terminal instead.</p>;
}
