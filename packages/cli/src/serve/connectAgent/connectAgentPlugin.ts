import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { crossSite, type BridgeContext, type BridgePlugin, type BridgePluginFactory } from '@teamtrail/core/bridge';
import { runConnect, type ConnectOutcome, type ConnectTarget } from '../../connect';
import type { SelfCommand } from '../../selfCommand';
import { agentsSetUp } from './agentsSetUp';

export const CONNECT_AGENT_PATH = '/connect-agent';

/** What `POST /connect-agent` answers: how it went and the lines `teamtrail connect` would have printed. */
export interface ConnectAgentReply {
  outcome: ConnectOutcome;
  lines: string[];
}

type Run = typeof runConnect;

const json = (res: ServerResponse, status: number, v: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(v));
};

async function bodyOf(req: IncomingMessage): Promise<{ agent?: unknown; sandbox?: unknown } | undefined> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as { agent?: unknown; sandbox?: unknown };
  } catch {
    return undefined;
  }
}

/** Claude Code's sandbox as the checkbox left it: on unless unticked. Codex keeps its own. */
function sandboxOf(agent: ConnectTarget, ticked: unknown) {
  if (agent !== 'claude') return undefined;
  return ticked === false ? 'declined' : 'on';
}

/**
 * Setup's Connect button: `GET /connect-agent` says which agents are set up here already (agentsSetUp.ts), and
 * `POST /connect-agent { agent: 'claude' | 'codex', sandbox: boolean }` does what
 * `teamtrail connect <agent>` does in this repo's folder, so nobody needs a second terminal. This machine only
 * (core's thisMachineRoutes.ts): it changes the agent's own config. What it did is printed in the Lookout's terminal
 * too, as `connect` prints it.
 */
export function connectAgentPlugin(o: {
  cwd: string;
  self: SelfCommand;
  run?: Run;
  print?: (s: string) => void;
}): BridgePluginFactory {
  const run = o.run ?? runConnect;
  const print = o.print ?? ((s: string) => void process.stdout.write(`${s}\n`));
  return (ctx: BridgeContext): BridgePlugin => {
    const handle = async (req: IncomingMessage, res: ServerResponse, url: URL) => {
      if (url.pathname !== CONNECT_AGENT_PATH) return false;
      if (crossSite(req)) return (json(res, 403, { error: 'cross-site request refused' }), true);
      if (req.method === 'GET') return (json(res, 200, agentsSetUp(o.cwd)), true);
      if (req.method !== 'POST') return (json(res, 405, { error: 'method not allowed' }), true);
      const b = await bodyOf(req);
      const agent = b?.agent;
      if (agent !== 'claude' && agent !== 'codex')
        return (json(res, 400, { error: '"agent" must be claude or codex' }), true);
      const lines: string[] = [];
      const outcome = run(agent as ConnectTarget, {
        cwd: o.cwd,
        dir: path.relative(o.cwd, ctx.root) || '.',
        self: o.self,
        protectConfig: true,
        sandbox: sandboxOf(agent, b?.sandbox),
        print: (s) => void lines.push(s),
      });
      print(`\n  Connected ${agent === 'claude' ? 'Claude Code' : 'Codex'} from the Lookout\n`);
      for (const l of lines) print(l);
      json(res, 200, { outcome, lines } satisfies ConnectAgentReply);
      return true;
    };
    return { handle, close: () => {} };
  };
}
