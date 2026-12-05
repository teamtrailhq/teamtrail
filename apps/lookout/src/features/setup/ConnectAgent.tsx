import { BRAND } from '@teamtrail/core';
import { useState } from 'react';
import { Button, Disclosure } from '../../components/ui';
import { connectAgent, type ConnectResult } from '../../lib/connectAgent';
import { AgentCommand } from '../trail/AgentCommand';
import { ConnectResultLine } from './ConnectResultLine';

/**
 * Setup step 2's one action: Connect does what `teamtrail connect <agent>` does (lib/connectAgent.ts). Under Options,
 * Claude Code's sandbox (on unless unticked) and the command for anyone who'd rather run it themselves.
 */
export function ConnectAgent(props: {
  target: 'claude' | 'codex';
  name: string;
  result?: ConnectResult;
  onResult: (r: ConnectResult) => void;
}) {
  const [sandbox, setSandbox] = useState(true);
  const [busy, setBusy] = useState(false);
  const done = props.result?.kind === 'registered';
  const connect = async () => {
    setBusy(true);
    props.onResult(await connectAgent({ agent: props.target, sandbox }));
    setBusy(false);
  };
  return (
    <div className="setup-connect">
      {props.result && <ConnectResultLine result={props.result} target={props.target} name={props.name} />}
      {!done && (
        <>
          <Button variant="primary" className="setup-big" disabled={busy} onClick={() => void connect()}>
            {busy ? 'Connecting…' : `Connect ${props.name}`}
          </Button>
          <Disclosure label="Options" hideLabel="Hide options">
            {props.target === 'claude' && (
              <label className="setup-check">
                <input type="checkbox" checked={sandbox} onChange={(e) => setSandbox(e.target.checked)} />
                <span>
                  Turn on Claude Code’s sandbox
                  <span className="t-meta"> Its shell commands can’t read {BRAND.name}’s own settings.</span>
                </span>
              </label>
            )}
            <p className="t-meta">Or run it yourself in this repo’s folder:</p>
            <AgentCommand command={`npx ${BRAND.slug} connect ${props.target}`} />
          </Disclosure>
        </>
      )}
    </div>
  );
}
