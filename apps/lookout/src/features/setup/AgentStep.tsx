import { AGENT_INTEGRATIONS, BRAND } from '@teamtrail/core';
import { Choice } from '../../components/ui';
import { ConnectAgent } from './ConnectAgent';
import { StartAgent } from './StartAgent';

const PRIMARY = AGENT_INTEGRATIONS.filter((a) => a.status === 'primary');

/**
 * The coding agent: Connect does what `teamtrail connect` does, then one command opens it here charting the first
 * idea, and a live tick once it works with Teamtrail (a session opens on its first trail call, so `/scout new`
 * shows it, not the bare connection).
 */
export function AgentStep(props: { agent: string; onAgent: (id: string) => void; connected: boolean }) {
  const agent = PRIMARY.find((a) => a.id === props.agent) ?? PRIMARY[0];
  const target = agent.id === 'codex' ? 'codex' : 'claude';
  return (
    <>
      <div className="choice-row">
        {PRIMARY.map((a) => (
          <Choice key={a.id} on={a.id === agent.id} title={a.name} onClick={() => props.onAgent(a.id)} />
        ))}
      </div>
      <ConnectAgent key={target} target={target} name={agent.name} />
      <StartAgent target={target} name={agent.name} />
      <p className={props.connected ? 'setup-live ok' : 'setup-live'} role="status">
        {props.connected
          ? `Connected: ${agent.name} is working with ${BRAND.name}.`
          : `Waiting for ${agent.name}: it shows here once it starts the trail.`}
      </p>
    </>
  );
}
