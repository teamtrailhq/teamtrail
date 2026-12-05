import { useState } from 'react';
import { Button } from '../../components/ui';
import type { AgentRun } from '../../lib/agentRuns';
import type { AgentRunsControl } from './useAgentRuns';

const LEAD: Record<AgentRun['state'], string> = {
  running: 'Agent at work in the background',
  stopping: 'Stopping the agent…',
  finished: 'The agent finished',
  stopped: 'Agent stopped',
  failed: 'The agent stopped with an error',
};

function detail(run: AgentRun) {
  if (run.state === 'running') return run.last ?? 'Claude Code is starting on the trail.';
  if (run.state === 'failed')
    return `${run.last ?? `Exit code ${run.exitCode ?? '?'}`} · Output: .teamtrail/${run.log}`;
  return run.last ?? '';
}

/**
 * The trail's background agent over the map: what it last said and Stop while it runs; once it ends, how, with Start
 * again (and ×, which hides it until the next run). Nothing when this Lookout never ran one on the trail.
 */
export function AgentRunBanner({ runs, trail }: { runs: AgentRunsControl; trail?: string }) {
  const [hidden, setHidden] = useState<string>();
  const run = trail ? runs.latest(trail) : undefined;
  if (!run || run.id === hidden) return null;
  const live = run.state === 'running' || run.state === 'stopping';
  const edge = run.state === 'failed' ? 'edge-attention' : 'edge-neutral';
  return (
    <div className={`map-banner agent-run-banner ${edge}`} role="status">
      <span className="mb-text">
        <span className="mb-lead">{LEAD[run.state]}</span>
        <span className="t-meta" title={run.last}>
          {runs.error ?? detail(run)}
        </span>
      </span>
      {run.state === 'running' && (
        <Button size="sm" variant="ghost" disabled={runs.busy} onClick={() => void runs.stop(run.id)}>
          Stop
        </Button>
      )}
      {!live && (
        <>
          <Button size="sm" disabled={runs.busy || !!runs.blocked} onClick={() => void runs.start(run.trail)}>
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
