import type { ConnectResult } from '../../lib/connectAgent';

const INSTALL: Record<'claude' | 'codex', string> = {
  claude: 'Claude Code isn’t installed on this machine. Install it, then press Connect again.',
  codex: 'Codex isn’t installed on this machine. Install it, then press Connect again.',
};

/** What Connect came to, in a line: set up, the agent isn't installed, or why not. */
export function ConnectResultLine(props: { result: ConnectResult; target: 'claude' | 'codex'; name: string }) {
  const { result } = props;
  if (result.kind === 'registered')
    return (
      <p className="setup-live ok" role="status">
        ✓ {props.name} is set up for this repo.
      </p>
    );
  const text = result.kind === 'missing' ? INSTALL[props.target] : result.text;
  return (
    <p className="setup-live bad" role="alert">
      {text}
    </p>
  );
}
