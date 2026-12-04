import { apiBase } from './apiBase';

/** How setup's Connect went: done, the agent isn't installed, or why not in a line (the server's own words). */
export type ConnectResult = { kind: 'registered' } | { kind: 'missing' } | { kind: 'error'; text: string };

const NOT_HERE = "This Lookout can't connect agents from here. Run the command below in this repo's folder instead.";

/** The line of `connect`'s output that says why registering failed, else a plain fallback. */
function failedLine(lines: unknown) {
  const all = Array.isArray(lines) ? lines.map(String) : [];
  const line = all.find((l) => l.includes('MCP server'))?.replace(/^\s*MCP server\s*/, '');
  return line ? `Not connected: ${line}` : 'Not connected. Run the command below in this repo’s folder instead.';
}

/**
 * Setup's Connect button: asks this machine's Lookout to run `teamtrail connect <agent>` in the repo's folder
 * (`POST /connect-agent`, the CLI's connectAgentPlugin.ts). A server without the route (the dev server, a hosted
 * Lookout) or another device gets a line pointing at the command instead.
 */
export async function connectAgent(o: { agent: 'claude' | 'codex'; sandbox: boolean }): Promise<ConnectResult> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}/connect-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(o),
    });
  } catch {
    return { kind: 'error', text: "The Lookout didn't answer. Is `teamtrail` still running?" };
  }
  const body = (await res.json().catch(() => ({}))) as { outcome?: unknown; lines?: unknown; error?: unknown };
  if (res.status === 404 || res.status === 405) return { kind: 'error', text: NOT_HERE };
  if (!res.ok) return { kind: 'error', text: String(body.error ?? `The Lookout answered ${res.status}.`) };
  if (body.outcome === 'registered') return { kind: 'registered' };
  if (body.outcome === 'missing') return { kind: 'missing' };
  return { kind: 'error', text: failedLine(body.lines) };
}
