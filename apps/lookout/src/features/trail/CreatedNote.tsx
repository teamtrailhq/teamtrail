import { Button } from '../../components/ui';
import { hostedAgents, openHostedAgents } from '../../lib/hostedAgents';
import { trailAgentsPath } from '../../lib/trailAgents';
import { AgentCommand } from './AgentCommand';
import { ChecksNote } from './ChecksNote';
import { HostedStart } from './HostedStart';
import { resumeCommand } from './resumeCommand';
import type { MadeTrail } from './useCreateTrail';

/** "Trail #4 is on the map with 3 sources." */
function madeLine(made: MadeTrail) {
  const n = made.kept;
  const kept = n ? ` with ${n} source${n === 1 ? '' : 's'}` : '';
  return `Trail ${made.key} is on the map${kept}, starting with discovery.`;
}

/**
 * After New trail: the trail made, sources the server refused with Try again, and how to get it moving. Behind a
 * server that runs agents: Start the trail, right here; else the command that opens your agent on it.
 */
export function CreatedNote(props: {
  made: MadeTrail;
  onStarted?: () => void;
  onClose?: () => void;
  onRetry: () => void;
}) {
  const { made } = props;
  const refused = made.refused > 0 && (
    <span className="vf-err">
      {made.refused} source{made.refused === 1 ? ' was' : 's were'} not kept: see why above.{' '}
      <button type="button" className="d-more" onClick={props.onRetry}>
        Try again
      </button>
    </span>
  );
  if (trailAgentsPath())
    return (
      <div className="agent-draft created">
        <span>{madeLine(made)}</span>
        {refused}
        <HostedStart mapId={made.id} onStarted={props.onStarted} />
        <ChecksNote onOpen={props.onClose} />
      </div>
    );
  const page = hostedAgents();
  if (page)
    return (
      <div className="agent-draft created">
        <span>{madeLine(made)} Turn your agents on for it to get it moving.</span>
        {refused}
        <Button onClick={openHostedAgents}>{page.label}</Button>
      </div>
    );
  return (
    <div className="agent-draft created">
      <span>{madeLine(made)} Start it in Claude Code, in a terminal in this repo&apos;s folder:</span>
      {refused}
      <AgentCommand command={resumeCommand('claude', made.id)} label="Copy command" />
      <span className="t-meta">
        In Codex, paste <code className="t-code">{resumeCommand('codex', made.id)}</code>. Your agent reads the goal and
        every source, asks you what it can&apos;t tell, and writes the brief. Nothing is built until you approve the
        plan.
      </span>
    </div>
  );
}
