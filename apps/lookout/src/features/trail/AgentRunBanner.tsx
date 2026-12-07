import { useState } from 'react';
import { Button } from '../../components/ui';
import type { AgentRun } from '../../lib/agentRuns';
import { runBilling } from '../../lib/billingNote';
import { shortModel } from '../../lib/shortModel';
import type { AgentRunsControl } from './useAgentRuns';

const LEAD: Record<AgentRun['state'], string> = {
  running: 'Agent at work in the background',
  stopping: 'Stopping the agent…',
  finished: 'The agent finished',
  stopped: 'Agent stopped',
  failed: 'The agent stopped with an error',
};

/** The model and how it's paid for, once Claude Code said so: "Opus 5.5 · on your plan". */
function about(run: AgentRun) {
  const bits = [run.model && shortModel(run.model), runBilling(run)?.tag].filter(Boolean);
  return bits.length ? `${bits.join(' · ')} · ` : '';
}

function detail(run: AgentRun) {
  if (run.state === 'running') return about(run) + (run.last ?? 'Claude Code is starting on the trail.');
  if (run.state === 'failed')
    return `${run.last ?? `Exit code ${run.exitCode ?? '?'}`} · Output: .teamtrail/${run.log}`;
  return run.last ?? '';
}

/** The lead while a crew runs: how many agents are at work, one per ticket, or that it waits for ready tickets. */
function crewLead(running: number) {
  if (running === 0) return 'Waiting for ready tickets';
  if (running === 1) return '1 agent at work · one more for each ticket that gets ready';
  return `${running} agents at work, one per ticket`;
}

/** Without a worktree per ticket, agents share the checkout: build tickets then run one at a time. */
const NO_WORKTREES =
  'Build tickets run one at a time: turn on a worktree per ticket (Settings → Where agents work) to run them side by side.';

/**
 * The trail's background agents over the map: what the newest last said and Stop (every agent on the trail) while
 * they run; with a crew, how many are at work, and that build tickets wait their turn without worktrees; once they end, how, with Start again (and ×, which hides it
 * until the next run). Nothing when this Lookout never ran one on the trail.
 */
export function AgentRunBanner({ runs, trail }: { runs: AgentRunsControl; trail?: string }) {
  const [hidden, setHidden] = useState<string>();
  const run = trail ? runs.latest(trail) : undefined;
  if (!trail || !run || run.id === hidden) return null;
  const live = runs.live(trail);
  const crew = runs.crew(trail) !== undefined;
  const started = live.length > 0 || crew;
  const shown = live[0] ?? run;
  const lead = crew && shown.state !== 'stopping' ? crewLead(live.length) : LEAD[shown.state];
  const edge = !started && run.state === 'failed' ? 'edge-attention' : 'edge-neutral';
  return (
    <div className={`map-banner agent-run-banner ${edge}`} role="status">
      <span className="mb-text">
        <span className="mb-lead">{lead}</span>
        <span className="t-meta" title={[runBilling(shown)?.text, shown.last].filter(Boolean).join('\n')}>
          {runs.error ?? detail(shown)}
        </span>
        {crew && !runs.worktrees && <span className="t-meta">{NO_WORKTREES}</span>}
      </span>
      {started && (
        <Button size="sm" variant="ghost" disabled={runs.busy} onClick={() => void runs.stopTrail(trail)}>
          {live.length > 1 ? 'Stop all' : 'Stop'}
        </Button>
      )}
      {!started && (
        <>
          <Button size="sm" disabled={runs.busy || !!runs.blocked} onClick={() => void runs.start(trail)}>
            Start again
          </Button>
          <Button size="sm" variant="ghost" aria-label="Hide" onClick={() => setHidden(run.id)}>
            ×
          </Button>
        </>
      )}
    </div>
  );
}
