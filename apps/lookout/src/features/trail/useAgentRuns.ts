import { useEffect, useState } from 'react';
import { type AgentRunsView, startAgentRun, stopAgentRun } from '../../lib/agentRuns';
import { reloadAgentRuns, subscribeAgentRuns } from '../../lib/agentRunsStore';
import { managedSignIn } from '../../lib/managedSignIn';
import { startModel } from '../../lib/startModel';

/**
 * The agents this Lookout runs in the background (one reader for the page, agentRunsStore.ts). `start` runs one on a
 * trail on the model this browser picked (true once it started), `stop` ends one; `error` says why the last click
 * didn't. Nothing behind a server that runs agents itself, which has its own Start the trail.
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
    busy,
    error,
    start: (trail: string) => act(startAgentRun(trail, startModel() || undefined)),
    stop: (id: string) => act(stopAgentRun(id)),
    /** The trail's latest run, running or not. */
    latest: (trail: string) => view?.runs.find((r) => r.trail === trail),
  };
}

export type AgentRunsControl = ReturnType<typeof useAgentRuns>;
