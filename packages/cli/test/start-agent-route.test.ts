import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { startAgentPlugin } from '../src/serve/startAgent/startAgentPlugin';

let server: http.Server | undefined;
const made: string[] = [];
afterEach(() => {
  server?.close();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

/** A repo with one trail, Claude Code set up or not, the plugin on a port and Terminal replaced by a recorder. */
async function serve(o: { claude: boolean; fails?: string }) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-start-agent-'));
  made.push(repo);
  const root = path.join(repo, '.teamtrail');
  fs.mkdirSync(path.join(root, 'data-export'), { recursive: true });
  fs.writeFileSync(path.join(root, 'data-export', 'map.md'), '---\ntitle: Data export\n---\n');
  if (o.claude) {
    fs.mkdirSync(path.join(repo, '.claude', 'commands'), { recursive: true });
    fs.writeFileSync(path.join(repo, '.claude', 'commands', 'scout.md'), '# /scout\n');
  }
  const opened: { cwd: string; line: string }[] = [];
  const open = async (x: { cwd: string; line: string }) => {
    opened.push(x);
    return o.fails ? { ok: false as const, why: o.fails } : { ok: true as const };
  };
  const plugin = startAgentPlugin({ cwd: repo, open })({
    root,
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
    fetch(`http://127.0.0.1:${port}/start-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  return { repo, opened, post, port };
}

it('opens Terminal in the repo with Claude Code on the trail, the line quoted for a shell', async () => {
  const s = await serve({ claude: true });
  const r = await s.post({ trail: 'data-export' });
  expect(r.status).toBe(200);
  expect(s.opened).toEqual([{ cwd: s.repo, line: "claude '/scout resume data-export'" }]);
});

it('refuses a trail that is not one, a name that could be anything, and before Claude Code is set up', async () => {
  const s = await serve({ claude: true });
  expect((await s.post({ trail: 'nope' })).status).toBe(404);
  expect((await s.post({ trail: "x'; rm -rf ~; '" })).status).toBe(400);
  expect((await s.post({ trail: '../data-export' })).status).toBe(400);
  const before = await serve({ claude: false });
  const r = await before.post({ trail: 'data-export' });
  expect(r.status).toBe(409);
  expect(s.opened).toEqual([]);
  expect(before.opened).toEqual([]);
});

it('says why Terminal did not open, refuses a cross-site page, and says whether it can', async () => {
  const s = await serve({ claude: true, fails: 'macOS didn’t allow Teamtrail to open Terminal' });
  const r = await s.post({ trail: 'data-export' });
  expect(r.status).toBe(409);
  expect(await r.json()).toEqual({ error: 'macOS didn’t allow Teamtrail to open Terminal' });
  expect((await s.post({ trail: 'data-export' }, { Origin: 'https://evil.example' })).status).toBe(403);
  const can = (await (await fetch(`http://127.0.0.1:${s.port}/start-agent`)).json()) as { available: boolean };
  expect(can.available).toBe(process.platform === 'darwin');
});
