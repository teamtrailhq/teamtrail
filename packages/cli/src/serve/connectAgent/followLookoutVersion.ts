import { spawn } from 'node:child_process';
import { BRAND } from '@teamtrail/core';
import { runConnect, type ConnectOutcome } from '../../connect';
import type { SelfCommand } from '../../selfCommand';

/** `claude mcp get` as it ran: its output, or missing when Claude Code isn't on PATH. */
export interface McpGet {
  status: number | null;
  out: string;
  missing?: boolean;
}

const claudeGet = (cwd: string): Promise<McpGet> =>
  new Promise((resolve) => {
    const child = spawn('claude', ['mcp', 'get', BRAND.slug], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => (out += String(d)));
    child.stderr.on('data', (d) => (out += String(d)));
    const timer = setTimeout(() => child.kill(), 15_000);
    child.on('error', () => (clearTimeout(timer), resolve({ status: null, out, missing: true })));
    child.on('close', (status) => (clearTimeout(timer), resolve({ status, out })));
  });

/** The `teamtrail@<version>` a repo's own Claude Code registration starts, when it was pinned to a published one. */
export function pinnedInClaude(out: string): string | undefined {
  if (!/Scope:\s*Local config/i.test(out)) return undefined;
  const args = /Args:\s*(.*)/.exec(out)?.[1] ?? '';
  return new RegExp(`(?:^|\\s)(${BRAND.npm}@\\S+)`).exec(args)?.[1];
}

/**
 * The agent follows the Lookout: when this repo's Claude Code was connected to another published version of
 * Teamtrail, starting this one connects it again as setup's Connect would, so the agent's tools and instructions
 * match what the person runs. Only a registration `connect` made (local scope, pinned to a published version), only
 * when this Lookout is a published version too, and never a registration by path or one the person made by hand
 * elsewhere. Returns the line to print, or nothing when there was nothing to change.
 */
export async function followLookoutVersion(o: {
  cwd: string;
  dir: string;
  self: SelfCommand;
  get?: (cwd: string) => Promise<McpGet>;
  connect?: (...a: Parameters<typeof runConnect>) => ConnectOutcome | Promise<ConnectOutcome>;
}): Promise<string | undefined> {
  if (!o.self.pinned) return undefined;
  const got = await (o.get ?? claudeGet)(o.cwd);
  if (got.missing || got.status !== 0) return undefined;
  const was = pinnedInClaude(got.out);
  if (!was || was === o.self.pinned) return undefined;
  const lines: string[] = [];
  const outcome = await (o.connect ?? runConnect)('claude', {
    cwd: o.cwd,
    dir: o.dir,
    self: o.self,
    noRegister: true,
    protectConfig: true,
    print: (s) => void lines.push(s),
  });
  if (outcome !== 'registered')
    return `Claude Code here still starts ${was}: connecting it to ${o.self.pinned} failed. Run: npx -y ${o.self.pinned} connect claude`;
  return `Claude Code here now starts ${o.self.pinned} (was ${was}). Restart Claude Code sessions open in this repo.`;
}
