/*
 * How Teamtrail runs the app to walk user flows (model/flow.ts): `app` in verification.json, approved with the checks
 * (the same file, the same hash). Teamtrail starts it in the ticket's worktree with the checks' environment, waits
 * until it answers, walks the flows with Playwright and stops it.
 */

/** The port placeholder: Teamtrail picks a free port per run and passes it as `PORT` too, so parallel runs don't clash. */
export const APP_PORT = '{port}';

/** The check guard's name for what `app.start` runs (checkGuard/prefixedSpecs.ts). */
export const APP_CHECK = 'app:start';

export interface AppSpec {
  /** argv, never a shell string: `["npm", "run", "dev", "--", "--port", "{port}"]`. */
  start: string[];
  /** Relative to the repo root; must stay inside it. */
  cwd?: string;
  /** Where it answers once ready: http on 127.0.0.1 or localhost, usually with `{port}`. Flows' paths are under it. */
  readyUrl: string;
  readyTimeoutSec: number;
  /** For walking every flow of one completion together. */
  flowTimeoutSec: number;
  /** More files the app's start depends on, for the check guard (like a check's `guards`). */
  guards?: string[];
}
