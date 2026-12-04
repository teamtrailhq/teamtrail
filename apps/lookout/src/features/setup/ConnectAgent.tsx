import { BRAND } from '@teamtrail/core';
import { useState } from 'react';
import { Button, Disclosure } from '../../components/ui';
import { connectAgent, type ConnectResult } from '../../lib/connectAgent';
import { AgentCommand } from '../trail/AgentCommand';
import { ConnectResultLine } from './ConnectResultLine';

/**
 * Setup's first agent step: one click does what `teamtrail connect <agent>` does (lib/connectAgent.ts), with
 * Claude Code's sandbox as a checkbox, on unless unticked. The command stays one click away for anyone who'd rather
 * run it themselves.
 */
export function ConnectAgent(props: { target: 'claude' | 'codex'; name: string }) {
  const [sandbox, setSandbox] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ConnectResult>();
  const connect = async () => {
    setBusy(true);
    setResult(await connectAgent({ agent: props.target, sandbox }));
    setBusy(false);
  };
  return (
    <div className="setup-connect">
      <div className="setup-places">
        <Button variant={result?.kind === 'registered' ? 'default' : 'primary'} disabled={busy} onClick={connect}>
          {busy ? 'Connecting…' : `Connect ${props.name}`}
        </Button>
        {props.target === 'claude' && (
          <label className="setup-check">
            <input type="checkbox" checked={sandbox} onChange={(e) => setSandbox(e.target.checked)} />
            Turn on Claude Code’s sandbox here
          </label>
        )}
      </div>
      {props.target === 'claude' && (
        <p className="t-meta">The sandbox keeps Claude Code’s shell commands out of {BRAND.name}’s own settings.</p>
      )}
      {result && <ConnectResultLine result={result} target={props.target} name={props.name} />}
      <Disclosure label="Run it yourself">
        <p className="t-meta">In a terminal in this repo’s folder:</p>
        <AgentCommand command={`npx ${BRAND.slug} connect ${props.target}`} />
      </Disclosure>
    </div>
  );
}
