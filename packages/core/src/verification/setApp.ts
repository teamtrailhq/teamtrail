import { existsSync } from 'node:fs';
import path from 'node:path';
import { checkArgv, checkNotice } from '../guides/checkArgv';
import { OperationError } from '../planning/operations/operationError';
import { checksApproval } from './checksApproval';
import { VERIFICATION_FILE } from './configFile';
import { parseApp } from './parseApp';
import { readRawConfig } from './rawConfig';
import { StaleChecks } from './setChecks';
import { writeApprovedConfig } from './writeApprovedConfig';

/** The app as the person set it, checked like a check's argv: refused shapes never, an unknown program once acknowledged. */
function checkedApp(app: unknown, acknowledged: boolean) {
  const errors: string[] = [];
  const parsed = parseApp(app, errors);
  if (!parsed) throw new OperationError(errors.join('; ') || '"app" is required');
  const spec = { run: parsed.start, ...(parsed.cwd ? { cwd: parsed.cwd } : {}) };
  const refused = checkArgv(spec);
  if (refused.length) throw new OperationError(`app.start: ${refused.join('; ')}`);
  const notice = checkNotice(spec);
  if (notice && !acknowledged) throw new OperationError(`app.start: ${notice}`);
  return app as Record<string, unknown>;
}

/**
 * The trail lead sets how Teamtrail starts the app to walk user flows (`app` in verification.json), or removes it with
 * `app: null`, from the Lookout, approved in the same step, the app included because they were shown it. Only over
 * `base` (the file as they loaded it), and only while the file is the one approved here, so no command nobody looked
 * at is approved with it. Journaled.
 */
export function setApp(o: { root: string; app: unknown; base: string; by: string; acknowledged?: boolean }) {
  const now = checksApproval(o.root);
  if (o.base !== now.hash) throw new StaleChecks(`${VERIFICATION_FILE} changed since you opened it; look again`);
  const file = path.join(o.root, VERIFICATION_FILE);
  if (!existsSync(file)) throw new OperationError('Set the checks first: flows are walked only after they pass');
  if (now.waiting)
    throw new OperationError(`Approve ${VERIFICATION_FILE} first: it changed since it was approved here`);
  const { app: _old, ...raw } = readRawConfig(file, { v: 1 });
  const app = o.app === null ? undefined : checkedApp(o.app, !!o.acknowledged);
  const text = `${JSON.stringify({ ...raw, ...(app ? { app } : {}) }, null, 2)}\n`;
  return writeApprovedConfig({
    root: o.root,
    text,
    by: o.by,
    subject: app ? `how the app starts for user flows: ${(app.start as string[]).join(' ')}` : 'no app for user flows',
    shownApp: true,
  });
}
