import http from 'node:http';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import type { ConnectOptions, ConnectTarget } from '../src/connect';
import { connectAgentPlugin } from '../src/serve/connectAgent/connectAgentPlugin';

vi.mock('../commands/scout.md', () => ({ default: '# /scout' }));

let server: http.Server | undefined;
afterEach(() => server?.close());

const repo = path.join(path.sep, 'repos', 'aisle');
const self = { command: 'npx', args: ['-y', 'teamtrail@1.0.0'], pinned: 'teamtrail@1.0.0' };

/** The plugin alone on a port, with connect replaced by a recorder: nothing reaches a real agent's config. */
async function serve(outcome: 'registered' | 'missing' | 'failed' = 'registered') {
  const calls: { target: ConnectTarget; opts: ConnectOptions }[] = [];
  const run = (target: ConnectTarget, opts: ConnectOptions) => {
    calls.push({ target, opts });
    opts.print?.('  MCP server      not registered (boom). Run: claude mcp add …');
    return outcome;
  };
  const plugin = connectAgentPlugin({ cwd: repo, self, run, print: () => {} })({
    root: path.join(repo, '.teamtrail'),
    active: async () => undefined as never,
    url: () => undefined,
  });
  server = http.createServer((req, res) => {
    void plugin.handle(req, res, new URL(req.url!, 'http://127.0.0.1')).then((done) => {
      if (done) return;
      res.statusCode = 404;
      res.end();
    });
  });
  await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
  const { port } = server.address() as { port: number };
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    fetch(`http://127.0.0.1:${port}/connect-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  return { calls, post, port };
}

it('connects Claude Code in the repo folder, the sandbox on unless declined', async () => {
  const s = await serve();
  const on = await s.post({ agent: 'claude', sandbox: true });
  expect(on.status).toBe(200);
  expect(((await on.json()) as { outcome: string }).outcome).toBe('registered');
  await s.post({ agent: 'claude', sandbox: false });
  expect(s.calls.map((c) => [c.target, c.opts.cwd, c.opts.dir, c.opts.sandbox, c.opts.protectConfig])).toEqual([
    ['claude', repo, '.teamtrail', 'on', true],
    ['claude', repo, '.teamtrail', 'declined', true],
  ]);
  expect(s.calls[0].opts.self).toEqual(self);
});

it('connects Codex with no sandbox question, and says when the agent is missing', async () => {
  const s = await serve('missing');
  const r = await s.post({ agent: 'codex', sandbox: true });
  expect(await r.json()).toMatchObject({ outcome: 'missing' });
  expect(s.calls[0].opts.sandbox).toBeUndefined();
});

it('passes on why registering failed', async () => {
  const s = await serve('failed');
  const body = (await (await s.post({ agent: 'claude' })).json()) as { outcome: string; lines: string[] };
  expect(body.outcome).toBe('failed');
  expect(body.lines.join('\n')).toContain('not registered (boom)');
});

it('refuses another agent, another method and a cross-site page, running nothing', async () => {
  const s = await serve();
  expect((await s.post({ agent: 'cursor' })).status).toBe(400);
  const put = await fetch(`http://127.0.0.1:${s.port}/connect-agent`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
  });
  expect(put.status).toBe(405);
  expect((await s.post({ agent: 'claude' }, { Origin: 'https://evil.example' })).status).toBe(403);
  expect(s.calls).toEqual([]);
});

it('says which agents are set up here, so setup remembers a Connect made earlier', async () => {
  const s = await serve();
  const r = await fetch(`http://127.0.0.1:${s.port}/connect-agent`);
  expect(r.status).toBe(200);
  expect(Object.keys((await r.json()) as object).sort()).toEqual(['claude', 'codex']);
  expect(s.calls).toEqual([]);
});
