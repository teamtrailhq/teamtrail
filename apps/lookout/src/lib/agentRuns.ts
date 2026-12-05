import { apiBase } from './apiBase';

/** One agent this Lookout runs in the background (the CLI's startAgent/agentRuns.ts). */
export interface AgentRun {
  id: string;
  trail: string;
  state: 'running' | 'stopping' | 'finished' | 'stopped' | 'failed';
  startedAt: string;
  endedAt?: string;
  exitCode?: number | null;
  last?: string;
  log: string;
}

/** Whether this Lookout can start agents, why not now (`blocked`), and its runs. */
export interface AgentRunsView {
  available: boolean;
  blocked?: string;
  runs: AgentRun[];
}

const post = async (body: unknown): Promise<{ ok: true; run?: AgentRun } | { ok: false; text: string }> => {
  try {
    const res = await fetch(`${apiBase()}/start-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as { run?: AgentRun; error?: unknown };
    if (res.ok) return { ok: true, run: data.run };
    return { ok: false, text: String(data.error ?? `The Lookout answered ${res.status}.`) };
  } catch {
    return { ok: false, text: "The Lookout didn't answer. Is `teamtrail` still running?" };
  }
};

/** `GET /start-agent`; undefined where this Lookout doesn't run agents (behind a server, or an older CLI). */
export async function loadAgentRuns(): Promise<AgentRunsView | undefined> {
  try {
    const res = await fetch(`${apiBase()}/start-agent`);
    if (!res.ok) return undefined;
    const v = (await res.json()) as Partial<AgentRunsView>;
    return { available: v.available === true, blocked: v.blocked, runs: Array.isArray(v.runs) ? v.runs : [] };
  } catch {
    return undefined;
  }
}

/** Start the trail: the Lookout runs Claude Code on it in the background. */
export const startAgentRun = (trail: string) => post({ trail });

/** Stop a background agent and what it started. */
export const stopAgentRun = (id: string) => post({ stop: id });
