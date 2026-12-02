import { APP_CHECK } from '../model/app';
import type { CheckSpec, VerificationConfig } from '../model/verification';

/**
 * Each named check with its approved spec, its folder and `guards` moved under `prefix` (a repo whose tracker is in a
 * subfolder of the git worktree), in the order named; a name the config doesn't have is left out. `app:start` is the
 * app's start command (model/app.ts), when the config has one.
 */
export function prefixedSpecs(j: {
  config: VerificationConfig | undefined;
  checks: string[];
  prefix?: string;
}): { name: string; spec: CheckSpec }[] {
  const app = j.config?.app;
  // what starts the app flows are walked in is guarded like a check: a pass that rewired it proves nothing
  const appSpec: CheckSpec | undefined = app && {
    run: app.start,
    timeoutSec: app.readyTimeoutSec,
    ...(app.cwd ? { cwd: app.cwd } : {}),
    ...(app.guards ? { guards: app.guards } : {}),
  };
  const checks: Record<string, CheckSpec> = {
    ...(j.config?.checks ?? {}),
    ...(appSpec ? { [APP_CHECK]: appSpec } : {}),
  };
  return j.checks
    .filter((name) => checks[name])
    .map((name) => {
      const spec = checks[name];
      const cwd = [j.prefix, spec.cwd].filter(Boolean).join('/');
      const guards = spec.guards?.map((g) => [j.prefix, g.replace(/^\.\//, '')].filter(Boolean).join('/'));
      return { name, spec: { ...spec, ...(cwd ? { cwd } : {}), ...(guards ? { guards } : {}) } };
    });
}
