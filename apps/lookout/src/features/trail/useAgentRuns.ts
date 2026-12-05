import { useCallback, useEffect, useState } from 'react';
import { type AgentRunsView, loadAgentRuns, startAgentRun, stopAgentRun } from '../../lib/agentRuns';
import { managedSignIn } from '../../lib/managedSignIn';

const BUSY_MS = 3000;
const IDLE_MS = 15000;

/**
 * The agents this Lookout runs in the background, read every few seconds while one runs. `start` runs one on a trail
 * (true once it started), `stop` ends one; `error` says why the last click didn't. Nothing behind a server that runs
 * agents itself, which has its own Start the trail.
 */
export function useAgentRuns() {
  const [view, setView] = useState<AgentRunsView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const managed = !!(managedSignIn()?.agents || managedSignIn()?.trailAgents);
  const reload = useCallback(() => void loadAgentRuns().then(setView), []);
  const running = !!view?.runs.some((r) => r.state === 'running' || r.state === 'stopping');
  useEffect(() => {
    if (managed) return;
    reload();
    const t = setInterval(reload, running ? BUSY_MS : IDLE_MS);
    return () => clearInterval(t);
  }, [managed, reload, running]);
  const act = async (call: Promise<{ ok: boolean; text?: string }>) => {
    setBusy(true);
    setError(undefined);
    const r = await call;
    if (!r.ok) setError(r.text);
    reload();
    setBusy(false);
    return r.ok;
  };
  return {
    /** This Lookout can run agents (Claude Code found on its PATH). */
    available: !managed && !!view?.available,
    /** Why a trail can't start now: checks not approved, or Claude Code not set up. */
    blocked: view?.blocked,
    runs: view?.runs ?? [],
    busy,
    error,
    start: (trail: string) => act(startAgentRun(trail)),
    stop: (id: string) => act(stopAgentRun(id)),
    /** The trail's latest run, running or not. */
    latest: (trail: string) => view?.runs.find((r) => r.trail === trail),
  };
}

export type AgentRunsControl = ReturnType<typeof useAgentRuns>;
