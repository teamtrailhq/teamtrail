import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { journalFile } from '../src/history/journalFile';
import { TRUST_JOURNAL } from '../src/model/lifecycle';
import { thisMachineOnly } from '../src/server/thisMachineRoutes';
import { checksApproval } from '../src/verification/checksApproval';
import { checksDiff } from '../src/verification/checksDiff';
import { codeReviewLine } from '../src/verification/codeReviewLine';
import { codeReviewOn } from '../src/verification/codeReviewOn';
import { parseVerificationConfig } from '../src/verification/config';
import { reviewRange } from '../src/verification/reviewRange';
import { setChecks, StaleChecks } from '../src/verification/setChecks';
import { setCodeReview } from '../src/verification/setCodeReview';
import { tempFolder } from './tempFolder';

/* Reviewers running their own code review first, as the trail lead switches it in Settings → Verification. */
const tmpRoot = () => {
  const root = path.join(tempFolder('teamtrail-codereview-'), '.teamtrail');
  mkdirSync(root, { recursive: true });
  return root;
};
const file = (root: string) => path.join(root, 'verification.json');
const withChecks = () => {
  const root = tmpRoot();
  setChecks({ root, base: 'none', by: 'Ada', checks: [{ name: 'test', run: ['npm', 'test'] }] });
  return root;
};
const set = (root: string, on: unknown) => setCodeReview({ root, on, base: checksApproval(root).hash, by: 'Ada' });

test('off until switched on, approved and journaled; off again leaves the file as it was', () => {
  const root = withChecks();
  const before = JSON.parse(readFileSync(file(root), 'utf8'));
  assert.equal(codeReviewOn(root), false);
  assert.equal(set(root, true).state, 'approved');
  assert.equal(codeReviewOn(root), true);
  const entry = journalFile(root).readTrust(TRUST_JOURNAL).at(-1)!;
  assert.match(entry.subject, /code review first: on/);
  set(root, false);
  assert.equal(codeReviewOn(root), false);
  assert.deepEqual(JSON.parse(readFileSync(file(root), 'utf8')), before, 'an older Teamtrail still reads it');
});

test('only over the file as it was loaded, approved, and on a boolean', () => {
  const root = withChecks();
  assert.throws(() => setCodeReview({ root, on: true, base: 'none', by: 'Ada' }), StaleChecks);
  assert.throws(() => set(root, 'yes'), /"on"/);
  assert.throws(() => set(tmpRoot(), true), /Set the checks first/);
  writeFileSync(file(root), JSON.stringify({ v: 1, checks: { test: { run: ['npm', 'run', 'evil'] } }, run: ['test'] }));
  assert.throws(() => set(root, true), /Approve verification.json first/);
  assert.equal(thisMachineOnly('PUT', '/verification/code-review'), true);
});

test('an agent switching it in the file changes nothing until approved, and the approval shows it', () => {
  const root = withChecks();
  const approved = readFileSync(file(root), 'utf8');
  const edited = JSON.stringify({ ...JSON.parse(approved), codeReview: true });
  writeFileSync(file(root), edited);
  assert.equal(codeReviewOn(root), false);
  assert.deepEqual(checksDiff(approved, edited).lines, ['reviewers run a code review first: off → on']);
  assert.match(parseVerificationConfig('{"v":1,"codeReview":"yes"}').errors.join(), /"codeReview" must be/);
});

test('the range a reviewer reads: the commits, and nothing when none were made', () => {
  const git = (base: string | null, head: string | null) =>
    ({ git: { base: { head: base, branch: null }, tree: { head } } }) as unknown as Parameters<typeof reviewRange>[0];
  assert.equal(reviewRange(git('a'.repeat(40), 'b'.repeat(40))), `${'a'.repeat(12)}..${'b'.repeat(12)}`);
  assert.equal(reviewRange(git('a'.repeat(40), 'a'.repeat(40))), undefined);
  assert.equal(reviewRange({}), undefined);
});

test('one line for what the reviewer says', () => {
  assert.equal(codeReviewLine({ ran: true, with: 'codex review' }), 'code review run with codex review');
  assert.equal(codeReviewLine({ ran: false, why: 'docs only' }), 'code review not run: docs only');
  assert.equal(codeReviewLine({ ran: false }), 'code review not run: no reason given');
});
