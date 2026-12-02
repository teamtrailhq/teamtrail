import { checkArgv, checkNotice } from '../guides/checkArgv';
import type { AppSpec } from '../model/app';
import type { VerificationConfig } from '../model/verification';
import { commandLine } from './commandLine';

const shown = (a: AppSpec) =>
  `${commandLine(a.start)}${a.cwd ? ` in ${a.cwd}` : ''}, ready at ${a.readyUrl}` +
  (a.guards?.length ? `, guarding ${a.guards.join(', ')}` : '');

/**
 * How the app is started, as approving would change it (old → new): its exact argv and where it answers. Starting the
 * app runs the work's own code with this machine's environment, as checks do, so it is shown like a check.
 */
export function appLines(before: VerificationConfig | undefined, after: VerificationConfig | undefined): string[] {
  const was = before?.app;
  const now = after?.app;
  if (was && now) return shown(was) === shown(now) ? [] : [`app: ${shown(was)} → ${shown(now)}`];
  if (now) return [`+ app (starts the app to walk user flows): ${shown(now)}`];
  return was ? [`- app: ${shown(was)}`] : [];
}

/** The check lint's word on the start command (guides/checkArgv.ts), as advice, with whether it's a program it knows. */
export function appWarnings(after: VerificationConfig | undefined): { warnings: string[]; unknown: boolean } {
  const app = after?.app;
  if (!app) return { warnings: [], unknown: false };
  const spec = { run: app.start, ...(app.cwd ? { cwd: app.cwd } : {}) };
  const notice = checkNotice(spec);
  return {
    warnings: [...checkArgv(spec).map((p) => `app ${p}`), ...(notice ? [`app: ${notice}`] : [])],
    unknown: !!notice,
  };
}
