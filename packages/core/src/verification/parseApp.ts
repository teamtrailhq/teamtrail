import { APP_PORT, type AppSpec } from '../model/app';
import { checkGlobs, MAX_CHECK_GLOBS } from './checkGlobs';

export const DEFAULT_APP_READY_SEC = 60;
export const DEFAULT_FLOW_TIMEOUT_SEC = 300;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const ARG = (a: unknown) => typeof a === 'string' && a.length > 0 && a.length <= 300 && !/[\0\r\n]/.test(a);
const posInt = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v > 0;
const KEYS = ['start', 'cwd', 'readyUrl', 'readyTimeoutSec', 'flowTimeoutSec', 'guards'];

/** The ready URL as http on this machine's loopback, `{port}` allowed in place of the port. */
export function loopbackUrl(v: string): boolean {
  let url: URL;
  try {
    url = new URL(v.replace(APP_PORT, '1'));
  } catch {
    return false;
  }
  return url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && !url.username;
}

function timeouts(v: Obj, errors: string[]) {
  for (const k of ['readyTimeoutSec', 'flowTimeoutSec'])
    if (v[k] !== undefined && !posInt(v[k])) errors.push(`app.${k} must be a positive integer`);
  return {
    readyTimeoutSec: posInt(v.readyTimeoutSec) ? (v.readyTimeoutSec as number) : DEFAULT_APP_READY_SEC,
    flowTimeoutSec: posInt(v.flowTimeoutSec) ? (v.flowTimeoutSec as number) : DEFAULT_FLOW_TIMEOUT_SEC,
  };
}

/** Problems with start, readyUrl, cwd, guards and unknown keys go to `errors`; the guards when they are fine. */
function shapeProblems(v: Obj, errors: string[]): string[] | undefined {
  if (typeof v.start === 'string') errors.push('app.start must be an argv array, not a shell string');
  else if (!Array.isArray(v.start) || !v.start.length || v.start.length > 30 || !v.start.every(ARG))
    errors.push('app.start must be a non-empty array of up to 30 strings');
  if (typeof v.readyUrl !== 'string' || !loopbackUrl(v.readyUrl))
    errors.push(`app.readyUrl must be an http URL on 127.0.0.1 or localhost, like http://127.0.0.1:${APP_PORT}/`);
  if (
    v.cwd !== undefined &&
    (typeof v.cwd !== 'string' || v.cwd.startsWith('/') || v.cwd.split(/[\\/]/).includes('..'))
  )
    errors.push('app.cwd must be a folder inside the repo');
  const guards = checkGlobs(v.guards) ? v.guards : undefined;
  if (v.guards !== undefined && !guards)
    errors.push(`app.guards must list up to ${MAX_CHECK_GLOBS} repo-relative globs`);
  const unknown = Object.keys(v).filter((k) => !KEYS.includes(k));
  if (unknown.length) errors.push(`app: unknown ${unknown.join(', ')}`);
  return guards;
}

/**
 * `app` in verification.json: how to start the app user flows are walked in. Only the shape is checked here; whether
 * its argv is one the check lint accepts is shown with the approval (appDiff.ts), as for checks.
 */
export function parseApp(v: unknown, errors: string[]): AppSpec | undefined {
  if (v === undefined) return undefined;
  if (!isObj(v)) return void errors.push('"app" must be an object: start, readyUrl and optionally cwd');
  const before = errors.length;
  const guards = shapeProblems(v, errors);
  const times = timeouts(v, errors);
  if (errors.length > before) return undefined;
  return {
    start: v.start as string[],
    readyUrl: v.readyUrl as string,
    ...times,
    ...(typeof v.cwd === 'string' && v.cwd !== '.' ? { cwd: v.cwd } : {}),
    ...(guards?.length ? { guards } : {}),
  };
}
