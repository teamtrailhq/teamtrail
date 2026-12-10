import { existsSync } from 'node:fs';
import path from 'node:path';
import { OperationError } from '../planning/operations/operationError';
import { checksApproval } from './checksApproval';
import { VERIFICATION_FILE } from './configFile';
import { readRawConfig } from './rawConfig';
import { StaleChecks } from './setChecks';
import { writeApprovedConfig } from './writeApprovedConfig';

/**
 * The trail lead has reviewers run their own code review first (`codeReview` in verification.json), or stops it, from
 * the Lookout, approved in the same step. As setScope.ts: only over `base`, and only while the file is the one
 * approved here. Off takes the key out, so a Teamtrail from before it still reads the file. Journaled.
 */
export function setCodeReview(o: { root: string; on: unknown; base: string; by: string }) {
  if (typeof o.on !== 'boolean') throw new OperationError('"on" must be true or false');
  const now = checksApproval(o.root);
  if (o.base !== now.hash) throw new StaleChecks(`${VERIFICATION_FILE} changed since you opened it; look again`);
  const file = path.join(o.root, VERIFICATION_FILE);
  if (!existsSync(file)) throw new OperationError('Set the checks first: without them nothing is verified');
  if (now.waiting)
    throw new OperationError(`Approve ${VERIFICATION_FILE} first: it changed since it was approved here`);
  const { codeReview: _was, ...rest } = readRawConfig(file, { v: 1 });
  const next = o.on ? { ...rest, codeReview: true } : rest;
  return writeApprovedConfig({
    root: o.root,
    text: `${JSON.stringify(next, null, 2)}\n`,
    by: o.by,
    subject: `reviewers run a code review first: ${o.on ? 'on' : 'off'}`,
  });
}
