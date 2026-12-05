import { AGENT_INTEGRATIONS } from '@teamtrail/core';
import { useState } from 'react';
import { Button, Choice } from '../../components/ui';
import type { ConnectResult } from '../../lib/connectAgent';
import { ConnectAgent } from './ConnectAgent';
import { SetupFooter } from './SetupFooter';

const PRIMARY = AGENT_INTEGRATIONS.filter((a) => a.status === 'primary');

/**
 * Setup step 2, the coding agent: pick Claude Code or Codex, then Connect (what `teamtrail connect` does). An agent
 * already working with this Lookout counts as connected. Skip moves on; it can be connected later in Settings.
 */
export function AgentStep(props: {
  agent: string;
  onAgent: (id: string) => void;
  connected: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const agent = PRIMARY.find((a) => a.id === props.agent) ?? PRIMARY[0];
  const target = agent.id === 'codex' ? 'codex' : 'claude';
  const [result, setResult] = useState<ConnectResult>();
  const done = props.connected || result?.kind === 'registered';
  return (
    <>
      <div className="setup-body">
        <div className="choice-row">
          {PRIMARY.map((a) => (
            <Choice
              key={a.id}
              on={a.id === agent.id}
              title={a.name}
              onClick={() => {
                setResult(undefined);
                props.onAgent(a.id);
              }}
            />
          ))}
        </div>
        {props.connected && !result ? (
          <p className="setup-live ok" role="status">
            ✓ {agent.name} is working with this Lookout.
          </p>
        ) : (
          <ConnectAgent key={target} target={target} name={agent.name} result={result} onResult={setResult} />
        )}
      </div>
      <SetupFooter
        left={
          <Button variant="ghost" onClick={props.onBack}>
            Back
          </Button>
        }
        right={
          <>
            {!done && (
              <Button variant="ghost" onClick={props.onNext}>
                Skip for now
              </Button>
            )}
            <Button variant={done ? 'primary' : 'default'} onClick={props.onNext}>
              Next
            </Button>
          </>
        }
      />
    </>
  );
}
