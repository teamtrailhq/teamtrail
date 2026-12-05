import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { checksApproval } from '@teamtrail/core/agents';
import { crossSite, type BridgeContext, type BridgePlugin, type BridgePluginFactory } from '@teamtrail/core/bridge';
import { findProgram } from '@teamtrail/core/node';
import { agentsSetUp } from '../connectAgent/agentsSetUp';
import { AgentRuns } from './agentRuns';
import { claudeRun, isRunModel, RUN_MODELS, type RunCommand, type RunModel } from './runCommand';

export const START_AGENT_PATH = '/start-agent';

/** The program is there: an absolute path that exists, or a name on this Lookout's PATH. Nothing is run. */
const canRun = (file: string) => (path.isAbsolute(file) ? fs.existsSync(file) : !!findProgram(file, process.env));

const TRAIL = /^[a-z0-9][a-z0-9-]{0,99}$/;
const RUN_ID = /^[a-z0-9-]{1,140}$/;

const json = (res: ServerResponse, status: number, v: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(v));
};

async function bodyOf(req: IncomingMessage): Promise<{ trail?: unknown; stop?: unknown; model?: unknown }> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Why a trail can't start now, in the person's words; undefined when it can. Setup's first two steps first. */
export function whyNotStart(o: { cwd: string; root: string; checksReady: (root: string) => boolean }) {
  if (!o.checksReady(o.root))
    return 'Choose what done must pass first (setup’s first step, or Settings → Verification).';
  if (!agentsSetUp(o.cwd).claude) return 'Connect Claude Code first (setup’s second step, or Settings → Basics).';
  return undefined;
}

/**
 * Start the trail: `POST /start-agent { trail }` runs Claude Code in this repo on the trail, in the background
 * (agentRuns.ts), on the `model` the person picked (else Claude Code's default), and the person follows it in the
 * Lookout; `{ stop: <run id> }` stops one. `GET` lists the runs and
 * whether a trail can start here. Only for a trail in this tracker folder, once the checks are approved here and
 * Claude Code is set up for the repo. This machine only (core's thisMachineRoutes.ts).
 */
export function startAgentPlugin(o: {
  cwd: string;
  command?: (trail: string, model?: RunModel) => RunCommand;
  checksReady?: (root: string) => boolean;
}): BridgePluginFactory {
  const command = o.command ?? claudeRun;
  const checksReady = o.checksReady ?? ((root: string) => checksApproval(root).state === 'approved');
  return (ctx: BridgeContext): BridgePlugin => {
    const runs = new AgentRuns({ cwd: o.cwd, root: ctx.root, command });
    const view = () => ({
      available: canRun(command('x').file),
      models: RUN_MODELS,
      blocked: whyNotStart({ cwd: o.cwd, root: ctx.root, checksReady }),
      runs: runs.list(),
    });
    const start = (res: ServerResponse, trail: unknown, model: unknown) => {
      if (model !== undefined && !isRunModel(model)) return json(res, 400, { error: 'unknown model' });
      const picked = isRunModel(model) ? model : undefined;
      if (typeof trail !== 'string' || !TRAIL.test(trail) || !fs.existsSync(path.join(ctx.root, trail, 'map.md')))
        return json(res, 404, { error: 'no such trail' });
      const blocked = whyNotStart({ cwd: o.cwd, root: ctx.root, checksReady });
      if (blocked) return json(res, 409, { error: blocked });
      const on = runs.running(trail);
      if (on) return json(res, 200, { run: on, already: true });
      json(res, 200, { run: runs.start(trail, picked) });
    };
    const handle = async (req: IncomingMessage, res: ServerResponse, url: URL) => {
      if (url.pathname !== START_AGENT_PATH) return false;
      if (crossSite(req)) return (json(res, 403, { error: 'cross-site request refused' }), true);
      if (req.method === 'GET') return (json(res, 200, view()), true);
      if (req.method !== 'POST') return (json(res, 405, { error: 'method not allowed' }), true);
      const body = await bodyOf(req);
      if (body.stop === undefined) return (start(res, body.trail, body.model), true);
      if (typeof body.stop !== 'string' || !RUN_ID.test(body.stop))
        return (json(res, 404, { error: 'no such run' }), true);
      if (runs.stop(body.stop)) return (json(res, 200, { stopping: true }), true);
      return (json(res, 409, { error: 'That agent isn’t running.' }), true);
    };
    return { handle, close: () => runs.stopAll() };
  };
}
