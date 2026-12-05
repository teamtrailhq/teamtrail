import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { shellLine } from '@teamtrail/core';
import { crossSite, type BridgeContext, type BridgePlugin, type BridgePluginFactory } from '@teamtrail/core/bridge';
import { agentsSetUp } from '../connectAgent/agentsSetUp';
import { type OpenTerminal, openTerminal } from './openTerminal';

export const START_AGENT_PATH = '/start-agent';

const TRAIL = /^[a-z0-9][a-z0-9-]{0,99}$/;

const json = (res: ServerResponse, status: number, v: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(v));
};

async function trailOf(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try {
    return (JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as { trail?: unknown }).trail;
  } catch {
    return undefined;
  }
}

/** The command a click runs: Claude Code in this repo on `/scout resume <trail>`, as setup shows it to copy. */
export const startLine = (trail: string) => shellLine(['claude', `/scout resume ${trail}`]);

/**
 * Start the trail: `POST /start-agent { trail }` opens the person's own Terminal in this repo with Claude Code on
 * the trail (openTerminal.ts), the click being theirs; `GET /start-agent` says whether this machine can. The window
 * is theirs to watch and stop: Teamtrail doesn't schedule, supervise or restart it. Only for a trail in this tracker
 * folder and once Claude Code is set up here (agentsSetUp.ts). This machine only (core's thisMachineRoutes.ts).
 */
export function startAgentPlugin(o: { cwd: string; open?: OpenTerminal }): BridgePluginFactory {
  const open = o.open ?? openTerminal;
  return (ctx: BridgeContext): BridgePlugin => {
    const handle = async (req: IncomingMessage, res: ServerResponse, url: URL) => {
      if (url.pathname !== START_AGENT_PATH) return false;
      if (crossSite(req)) return (json(res, 403, { error: 'cross-site request refused' }), true);
      if (req.method === 'GET') return (json(res, 200, { available: process.platform === 'darwin' }), true);
      if (req.method !== 'POST') return (json(res, 405, { error: 'method not allowed' }), true);
      const trail = await trailOf(req);
      if (typeof trail !== 'string' || !TRAIL.test(trail)) return (json(res, 400, { error: 'no such trail' }), true);
      if (!fs.existsSync(path.join(ctx.root, trail, 'map.md')))
        return (json(res, 404, { error: 'no such trail' }), true);
      if (!agentsSetUp(o.cwd).claude)
        return (json(res, 409, { error: 'Connect Claude Code first, in Settings or setup' }), true);
      const r = await open({ cwd: o.cwd, line: startLine(trail) });
      json(res, r.ok ? 200 : 409, r.ok ? { started: true } : { error: r.why });
      return true;
    };
    return { handle, close: () => {} };
  };
}
