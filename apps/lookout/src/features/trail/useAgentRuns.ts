import { useEffect, useState } from 'react';
import { type AgentRun, type AgentRunsView, startAgentRun, stopAgentRun, stopTrailRuns } from '../../lib/agentRuns';
import { reloadAgentRuns, subscribeAgentRuns } from '../../lib/agentRunsStore';
import { managedSignIn } from '../../lib/managedSignIn';
import { startAgents } from '../../lib/startAgents';
import { startModel } from '../../lib/startModel';

/**
 * The agents this Lookout runs in the background (one reader for the page, agentRunsStore.ts). `start` runs a crew
 * on a trail, up to as many agents at once as this browser picked, on its model (true once it started), `stopTrail`
 * ends the crew and its agents, `stop` one; `error` says why the last click didn't. Nothing behind a server that runs agents itself, which has its own Start the trail.
 */
export function useAgentRuns() {
  const [view, setView] = useState<AgentRunsView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const managed = !!(managedSignIn()?.agents || managedSignIn()?.trailAgents);
  useEffect(() => (managed ? undefined : subscribeAgentRuns(setView)), [managed]);
  const act = async (call: Promise<{ ok: boolean; text?: string }>) => {
    setBusy(true);
    setError(undefined);
    const r = await call;
    if (!r.ok) setError(r.text);
    await reloadAgentRuns();
    setBusy(false);
    return r.ok;
  };
  return {
    /** This Lookout can run agents (Claude Code found on its PATH). */
    available: !managed && !!view?.available,
    /** Why a trail can't start now: checks not approved, or Claude Code not set up. */
    blocked: view?.blocked,
    runs: view?.runs ?? [],
    models: view?.models ?? [],
    /** The most agents a trail may run at once. */
    most: view?.most ?? 1,
    /** Each ticket gets its own worktree (else extra agents take only work that changes no code). */
    worktrees: !!view?.worktrees,
    busy,
    error,
    start: (trail: string) =>
      act(startAgentRun(trail, { model: startModel() || undefined, agents: Math.min(startAgents(), view?.most ?? 1) })),
    stop: (id: string) => act(stopAgentRun(id)),
    stopTrail: (trail: string) => act(stopTrailRuns(trail)),
    /** The trail's agents still running, newest first. */
    live: (trail: string): AgentRun[] =>
      (view?.runs ?? []).filter((r) => r.trail === trail && (r.state === 'running' || r.state === 'stopping')),
    /** How many agents the trail may run at once, while it was started with a crew and not stopped. */
    crew: (trail: string) => view?.crews.find((c) => c.trail === trail)?.most,
    /** The trail's latest run, running or not. */
    latest: (trail: string) => view?.runs.find((r) => r.trail === trail),
  };
}

export type AgentRunsControl = ReturnType<typeof useAgentRuns>;
