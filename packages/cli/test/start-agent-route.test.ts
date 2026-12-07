import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { claudeRun } from '../src/serve/startAgent/runCommand';
import { startAgentPlugin } from '../src/serve/startAgent/startAgentPlugin';

const closers: (() => void)[] = [];
const made: string[] = [];
afterEach(() => {
  for (const c of closers.splice(0)) c();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

/**
 * A stand-in agent: writes where and how it was started, says a line in Claude Code's stream-json, then ends at once
 * (`quick`), with an error (`broken`), or keeps running until stopped.
 */
const AGENT = `
const fs = require('node:fs');
const trail = process.argv[1];
const model = process.argv[2];
fs.writeFileSync('started.json', JSON.stringify({ cwd: process.cwd(), trail, ...(model ? { model } : {}) }));
console.log(JSON.stringify({ type: 'system', subtype: 'init', model: 'claude-' + (model || 'opus') + '-5-5', apiKeySource: 'none' }));
console.log(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'Reading the goal of ' + trail }] } }));
if (trail === 'quick') process.exit(0);
if (trail === 'broken') { console.error('boom'); process.exit(3); }
setInterval(() => {}, 1000);
`;

async function serve(o: { claude?: boolean; checks?: boolean } = {}) {
  const repo = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-start-agent-')));
  made.push(repo);
  const root = path.join(repo, '.teamtrail');
  for (const t of ['data-export', 'quick', 'broken']) {
    fs.mkdirSync(path.join(root, t), { recursive: true });
    fs.writeFileSync(path.join(root, t, 'map.md'), `---\ntitle: ${t}\n---\n`);
  }
  if (o.claude !== false) {
    fs.mkdirSync(path.join(repo, '.claude', 'commands'), { recursive: true });
    fs.writeFileSync(path.join(repo, '.claude', 'commands', 'scout.md'), '# /scout\n');
  }
  const plugin = startAgentPlugin({
    cwd: repo,
    command: (trail, model) => ({ file: process.execPath, args: ['-e', AGENT, trail, ...(model ? [model] : [])] }),
    checksReady: () => o.checks !== false,
  })({ root, active: async () => undefined as never, url: () => undefined });
  const server = http.createServer((req, res) => {
    void plugin.handle(req, res, new URL(req.url!, 'http://127.0.0.1')).then((done) => {
      if (done) return;
      res.statusCode = 404;
      res.end();
    });
  });
  closers.push(() => {
    plugin.close();
    server.close();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as { port: number };
  const url = `http://127.0.0.1:${port}/start-agent`;
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const get = async () =>
    (await (await fetch(url)).json()) as {
      available: boolean;
      blocked?: string;
      models: string[];
      most: number;
      crews: { trail: string; most: number }[];
      runs: {
        id: string;
        trail: string;
        state: string;
        last?: string;
        log: string;
        exitCode?: number;
        model?: string;
        billing?: string;
      }[];
    };
  /** Waits for the trail's latest run to reach `state`, reading the route as the page does. */
  const until = async (trail: string, state: string) => {
    for (let i = 0; i < 200; i++) {
      const run = (await get()).runs.find((r) => r.trail === trail);
      if (run?.state === state && (state !== 'running' || run.last)) return run;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`run of ${trail} never ${state}`);
  };
  return { repo, root, post, get, until };
}

it('runs the agent in the repo on the trail in the background, shows its words, and stops it with what it started', async () => {
  const s = await serve();
  const r = await s.post({ trail: 'data-export' });
  expect(r.status).toBe(200);
  const run = await s.until('data-export', 'running');
  expect(JSON.parse(fs.readFileSync(path.join(s.repo, 'started.json'), 'utf8'))).toEqual({
    cwd: s.repo,
    trail: 'data-export',
  });
  expect(run.last).toBe('Reading the goal of data-export');
  // what Claude Code said when it started: its model, and signed in with a plan (no API key)
  expect(run).toMatchObject({ model: 'claude-opus-5-5', billing: 'plan' });
  // one agent per trail: a second click shows the one at work
  expect(await (await s.post({ trail: 'data-export' })).json()).toMatchObject({ already: true, run: { id: run.id } });
  expect((await s.post({ stop: run.id })).status).toBe(200);
  await s.until('data-export', 'stopped');
  expect((await s.post({ stop: run.id })).status).toBe(409);
  // its output is kept local-only, out of git
  expect(fs.readFileSync(path.join(s.root, run.log), 'utf8')).toContain('Reading the goal');
  expect(fs.readFileSync(path.join(s.root, '.agents', '.gitignore'), 'utf8')).toBe('*\n');
});

it('runs on the model the person picked, and only one Claude Code knows', async () => {
  const s = await serve();
  expect((await s.get()).models).toEqual(['opus', 'sonnet', 'haiku']);
  expect((await s.post({ trail: 'quick', model: 'claude-opus-4; rm -rf ~' })).status).toBe(400);
  expect((await s.post({ trail: 'quick', model: 'sonnet' })).status).toBe(200);
  expect(await s.until('quick', 'finished')).toMatchObject({ model: 'claude-sonnet-5-5' });
  expect(JSON.parse(fs.readFileSync(path.join(s.repo, 'started.json'), 'utf8'))).toMatchObject({ model: 'sonnet' });
});

it('says how a run ended: finished, or failed with its exit code', async () => {
  const s = await serve();
  await s.post({ trail: 'quick' });
  await s.until('quick', 'finished');
  await s.post({ trail: 'broken' });
  expect(await s.until('broken', 'failed')).toMatchObject({ exitCode: 3 });
});

it('starts nothing before checks are approved and Claude Code is set up, and says which is missing', async () => {
  const noChecks = await serve({ checks: false });
  const r = await noChecks.post({ trail: 'data-export' });
  expect(r.status).toBe(409);
  expect(((await r.json()) as { error: string }).error).toMatch(/what done must pass/);
  expect((await noChecks.get()).blocked).toMatch(/what done must pass/);
  const noAgent = await serve({ claude: false });
  expect(((await (await noAgent.post({ trail: 'data-export' })).json()) as { error: string }).error).toMatch(
    /Connect Claude Code/,
  );
  expect((await noAgent.get()).runs).toEqual([]);
  expect(fs.existsSync(path.join(noChecks.repo, 'started.json'))).toBe(false);
});

it('refuses a trail that is not one, a run that is not one, and a cross-site page', async () => {
  const s = await serve();
  expect((await s.post({ trail: 'nope' })).status).toBe(404);
  expect((await s.post({ trail: "x'; rm -rf ~; '" })).status).toBe(404);
  expect((await s.post({ trail: '../data-export' })).status).toBe(404);
  expect((await s.post({ stop: '../../x' })).status).toBe(404);
  expect((await s.post({ trail: 'data-export' }, { Origin: 'https://evil.example' })).status).toBe(403);
  expect((await s.get()).available).toBe(true);
  expect((await s.get()).runs).toEqual([]);
});

it('takes how many agents may run at once, and stops every agent on the trail with stopTrail', async () => {
  const s = await serve();
  expect((await s.get()).most).toBe(5);
  expect((await s.post({ trail: 'data-export', agents: 9 })).status).toBe(400);
  expect((await s.post({ trail: 'data-export', agents: 2.5 })).status).toBe(400);
  expect((await s.post({ trail: 'data-export', agents: 3 })).status).toBe(200);
  await s.until('data-export', 'running');
  expect((await s.get()).crews).toEqual([{ trail: 'data-export', most: 3 }]);
  expect((await s.post({ stopTrail: '../x' })).status).toBe(404);
  expect((await s.post({ stopTrail: 'data-export' })).status).toBe(200);
  await s.until('data-export', 'stopped');
  expect((await s.get()).crews).toEqual([]);
  expect((await s.post({ stopTrail: 'data-export' })).status).toBe(409);
});

it('passes the picked model to Claude Code as --model', () => {
  expect(claudeRun('data-export', 'haiku').args.slice(-2)).toEqual(['--model', 'haiku']);
});

it('runs Claude Code headless on /scout resume, in auto mode, refusing what would wait for a prompt', () => {
  expect(claudeRun('data-export')).toEqual({
    file: 'claude',
    args: [
      '-p',
      '/scout resume data-export',
      '--permission-mode',
      'auto',
      '--permission-prompts',
      'none',
      '--output-format',
      'stream-json',
      '--verbose',
    ],
  });
});
