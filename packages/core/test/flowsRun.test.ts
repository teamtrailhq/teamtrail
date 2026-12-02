import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Criterion } from '../src/criteria/criteria';
import { runFlows } from '../src/flows/runFlows';
import type { AppSpec } from '../src/model/app';

const FAKES = path.join(import.meta.dirname, 'fakes');
let repo: string;
let root: string;

beforeEach(() => {
  repo = mkdtempSync(path.join(os.tmpdir(), 'tt-flows-'));
  root = path.join(repo, '.teamtrail');
  mkdirSync(root);
  mkdirSync(path.join(repo, 'node_modules/.bin'), { recursive: true });
  mkdirSync(path.join(repo, 'node_modules/@playwright/test'), { recursive: true });
  writeFileSync(path.join(repo, 'node_modules/@playwright/test/index.mjs'), 'export {};\n');
  copyFileSync(path.join(FAKES, 'fakePlaywright.mjs'), path.join(repo, 'node_modules/.bin/playwright'));
  chmodSync(path.join(repo, 'node_modules/.bin/playwright'), 0o755);
  copyFileSync(path.join(FAKES, 'flowApp.mjs'), path.join(repo, 'app.mjs'));
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

const APP: AppSpec = {
  start: [process.execPath, 'app.mjs'],
  readyUrl: 'http://127.0.0.1:{port}/',
  readyTimeoutSec: 10,
  flowTimeoutSec: 30,
};

const CRITERIA: Criterion[] = [
  {
    id: 'AC-1',
    kind: 'e2e',
    text: 'Searching v2 shows the release',
    flow: [
      { kind: 'goto', path: '/changelog?q=v2' },
      { kind: 'expect-url', path: '/changelog?q=v2' },
      { kind: 'expect-text', text: 'Release 2.0' },
    ],
  },
  {
    id: 'AC-2',
    kind: 'e2e',
    text: 'Shows 9.0',
    flow: [
      { kind: 'goto', path: '/changelog' },
      { kind: 'expect-text', text: 'Release 9.0' },
    ],
  },
  { id: 'AC-3', kind: 'unit', text: 'No flow, not walked' },
];

const walk = (app: AppSpec = APP, criteria = CRITERIA) =>
  runFlows({ root, repoRoot: repo, mapId: 'm', ticketId: '4', attemptId: 'A-1', app, criteria });

describe('walking user flows', () => {
  it('starts the app on a free port, walks each flow, keeps a screenshot of each and stops the app', async () => {
    const r = await walk();
    expect(r.notRun).toBeUndefined();
    expect(r.results.map((f) => [f.criterion, f.status, f.step])).toEqual([
      ['AC-1', 'passed', undefined],
      ['AC-2', 'failed', 2],
    ]);
    expect(r.results[1].error).toContain('getByText("Release 9.0") · element(s) not found');
    expect(r.results[0].shot).toMatchObject({
      by: 'teamtrail',
      type: 'image/png',
      file: '.evidence/m/4/A-1/shots/flow-AC-1.png',
    });
    expect(r.port).toBeGreaterThan(0);
    await expect(fetch(`http://127.0.0.1:${r.port}/`, { signal: AbortSignal.timeout(1000) })).rejects.toThrow();
    expect(existsSync(path.join(root, '.evidence/m/4/A-1/flows/AC-1.flow.mjs'))).toBe(true);
  });

  it('says why when it walks nothing: no Playwright, an app that exits, one that never answers', async () => {
    rmSync(path.join(repo, 'node_modules'), { recursive: true });
    expect((await walk()).notRun).toMatch(/Playwright is not installed/);
  });

  it('an app that exits before it answers', async () => {
    const r = await walk({ ...APP, start: [process.execPath, '-e', 'process.exit(3)'] });
    expect(r.notRun).toMatch(/the app exited \(code 3\)/);
    expect(r.results).toEqual([]);
  });

  it('an app that never answers is stopped when its time is up', async () => {
    const r = await walk({
      ...APP,
      start: [process.execPath, '-e', 'setInterval(() => {}, 1000)'],
      readyTimeoutSec: 1,
    });
    expect(r.notRun).toMatch(/didn't answer at http:\/\/127\.0\.0\.1:\d+\/ within 1 s/);
  });
});
