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
  /** The model it runs on, once Claude Code said so. */
  model?: string;
  /** A Claude plan (spend is an estimate at API prices) or an API key (billed at about that), once Claude Code said so. */
  billing?: 'plan' | 'api';
}

/** Whether this Lookout can start agents, why not now (`blocked`), and its runs. */
export interface AgentRunsView {
  available: boolean;
  blocked?: string;
  runs: AgentRun[];
  /** The models Start the trail may pick (Claude Code's aliases). */
  models: string[];
  /** The most agents a trail may run at once. */
  most: number;
  /** Trails started with a crew and not stopped, each with how many agents may run at once. */
  crews: { trail: string; most: number }[];
  /** Each ticket gets its own worktree: without, a crew's extra agents take only work that changes no code. */
  worktrees: boolean;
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
    const list = <T>(x: T[] | undefined) => (Array.isArray(x) ? x : []);
    return {
      available: v.available === true,
      blocked: v.blocked,
      runs: list(v.runs),
      models: list(v.models),
      most: typeof v.most === 'number' ? v.most : 1,
      crews: list(v.crews),
      worktrees: v.worktrees === true,
    };
  } catch {
    return undefined;
  }
}

/**
 * Start the trail: the Lookout runs Claude Code on it in the background, on `model` when one is picked, up to `agents`
 * at once, each on its own ticket.
 */
export const startAgentRun = (trail: string, o: { model?: string; agents?: number } = {}) =>
  post({ trail, ...(o.model ? { model: o.model } : {}), ...(o.agents && o.agents > 1 ? { agents: o.agents } : {}) });

/** Stop a background agent and what it started. */
export const stopAgentRun = (id: string) => post({ stop: id });

/** Stop the trail's crew and every agent it runs. */
export const stopTrailRuns = (trail: string) => post({ stopTrail: trail });
