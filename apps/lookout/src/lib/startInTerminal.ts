import { apiBase } from './apiBase';

/** How Start the trail went: Terminal opened on it, or why not in a line. */
export type StartResult = { ok: true } | { ok: false; text: string };

/** Whether this Lookout can open Terminal on a trail (`GET /start-agent`, the CLI's startAgentPlugin.ts). */
export async function canStartInTerminal(): Promise<boolean> {
  try {
    const res = await fetch(`${apiBase()}/start-agent`);
    return res.ok && ((await res.json()) as { available?: unknown }).available === true;
  } catch {
    return false;
  }
}

/** Start the trail: this machine's Lookout opens the person's Terminal in the repo with Claude Code on the trail. */
export async function startInTerminal(trail: string): Promise<StartResult> {
  try {
    const res = await fetch(`${apiBase()}/start-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trail }),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { error?: unknown };
    return { ok: false, text: String(body.error ?? `The Lookout answered ${res.status}.`) };
  } catch {
    return { ok: false, text: "The Lookout didn't answer. Is `teamtrail` still running?" };
  }
}
