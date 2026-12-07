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

/** The lead while a crew runs: how many are at work of how many may, or that it waits for work. */
function crewLead(running: number, most: number) {
  if (running === 0) return `Waiting for work for up to ${most} agents`;
  if (running === 1) return `1 agent at work · up to ${most} as tickets get ready`;
  return `${running} agents at work in the background`;
}

/**
 * The trail's background agents over the map: what the newest last said and Stop (every agent on the trail) while
 * they run; with a crew, how many work of how many may; once they end, how, with Start again (and ×, which hides it
 * until the next run). Nothing when this Lookout never ran one on the trail.
 */
export function AgentRunBanner({ runs, trail }: { runs: AgentRunsControl; trail?: string }) {
  const [hidden, setHidden] = useState<string>();
  const run = trail ? runs.latest(trail) : undefined;
  if (!trail || !run || run.id === hidden) return null;
  const live = runs.live(trail);
  const most = runs.crew(trail);
  const started = live.length > 0 || most !== undefined;
  const shown = live[0] ?? run;
  const lead = most && shown.state !== 'stopping' ? crewLead(live.length, most) : LEAD[shown.state];
  const edge = !started && run.state === 'failed' ? 'edge-attention' : 'edge-neutral';
  return (
    <div className={`map-banner agent-run-banner ${edge}`} role="status">
      <span className="mb-text">
        <span className="mb-lead">{lead}</span>
        <span className="t-meta" title={[runBilling(shown)?.text, shown.last].filter(Boolean).join('\n')}>
          {runs.error ?? detail(shown)}
        </span>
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
