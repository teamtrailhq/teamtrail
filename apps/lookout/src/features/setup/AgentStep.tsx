import { AGENT_INTEGRATIONS, BRAND } from '@teamtrail/core';
import { Choice } from '../../components/ui';
import { AgentCommand } from '../trail/AgentCommand';

const PRIMARY = AGENT_INTEGRATIONS.filter((a) => a.status === 'primary');

/**
 * The command that connects the coding agent here, with Copy, and a live tick once an agent works with Teamtrail (a
 * session opens on its first trail call, so `/scout new` shows it, not the bare connection).
 */
export function AgentStep(props: { agent: string; onAgent: (id: string) => void; connected: boolean }) {
  const agent = PRIMARY.find((a) => a.id === props.agent) ?? PRIMARY[0];
  const target = agent.id === 'codex' ? 'codex' : 'claude';
  const scout = agent.id === 'codex' ? '/prompts:scout' : '/scout';
  return (
    <>
      <div className="choice-row">
        {PRIMARY.map((a) => (
          <Choice key={a.id} on={a.id === agent.id} title={a.name} onClick={() => props.onAgent(a.id)} />
        ))}
      </div>
      <p className="t-body">In a terminal in this repo's folder, run:</p>
      <AgentCommand command={`npx ${BRAND.slug} connect ${target}`} />
      <p className="t-body">
        Then start a new {agent.name} session there and type <code>{scout} new "your idea"</code> to chart your first
        trail.
      </p>
      <p className={props.connected ? 'setup-live ok' : 'setup-live'} role="status">
        {props.connected
          ? `Connected: ${agent.name} is working with ${BRAND.name}.`
          : `Waiting for ${agent.name}: it shows here once you type the command in it.`}
      </p>
    </>
  );
}
