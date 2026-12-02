import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { approveChecksHere, checksApproval, trustedChecks } from '../src/verification/checksApproval';
import { setApp } from '../src/verification/setApp';
import { StaleChecks } from '../src/verification/setChecks';
import { tempFolder } from './tempFolder';

const file = (root: string) => path.join(root, 'verification.json');
const APP = { start: ['npm', 'run', 'dev', '--', '--port', '{port}'], readyUrl: 'http://127.0.0.1:{port}/' };

function approvedRoot() {
  const root = tempFolder('teamtrail-setapp-');
  const text = JSON.stringify({ v: 1, checks: { test: { run: ['npm', 'test'] } }, run: ['test'] });
  writeFileSync(file(root), text);
  approveChecksHere(root, 'Ada', text);
  return root;
}

test('sets how the app starts and approves it in the same step; null removes it', () => {
  const root = approvedRoot();
  const base = checksApproval(root).hash;
  // a program Teamtrail can't tell is asked about once, like a check's
  const own = { ...APP, start: ['./serve.sh', '{port}'] };
  assert.throws(() => setApp({ root, app: own, base, by: 'Ada' }), /unknown program/);
  const approval = setApp({ root, app: APP, base, by: 'Ada' });
  assert.equal(approval.state, 'approved');
  assert.deepEqual(trustedChecks(root).config.config?.app?.start, APP.start);
  const written = JSON.parse(readFileSync(file(root), 'utf8'));
  assert.deepEqual(written.checks, { test: { run: ['npm', 'test'] } });
  setApp({ root, app: null, base: checksApproval(root).hash, by: 'Ada' });
  assert.equal(JSON.parse(readFileSync(file(root), 'utf8')).app, undefined);
});

test('refused: a shell string, code in the argv, a URL off this machine, over a file that changed', () => {
  const root = approvedRoot();
  const base = checksApproval(root).hash;
  const set = (app: unknown) => () => setApp({ root, app, base, by: 'Ada', acknowledged: true });
  assert.throws(set({ ...APP, start: 'npm run dev' }), /argv array/);
  assert.throws(set({ ...APP, start: ['node', '-e', 'require("x")'] }), /app\.start/);
  assert.throws(set({ ...APP, readyUrl: 'https://example.test/' }), /127\.0\.0\.1 or localhost/);
  assert.throws(() => setApp({ root, app: APP, base: 'sha256:old', by: 'Ada' }), StaleChecks);
  assert.equal(JSON.parse(readFileSync(file(root), 'utf8')).app, undefined, 'nothing was written');
});
