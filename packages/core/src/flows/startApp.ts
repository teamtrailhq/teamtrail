import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';
import { killTree } from '../lib/killTree';
import { APP_PORT, type AppSpec } from '../model/app';
import { checkEnv } from '../verification/checkEnv';
import { confinedCwd } from '../verification/runCheck';
import { toolPathRefusal } from '../verification/toolPathRefusal';

const MAX_APP_LOG = 1_048_576;
const STOP_GRACE_MS = 3_000;

export interface RunningApp {
  /** Settles with why the app ended, if it ends before it's stopped. */
  exited: Promise<string>;
  stop(): Promise<void>;
}

/** `{port}` in an argument or the ready URL, as this run's port. */
export const withPort = (s: string, port: number) => s.split(APP_PORT).join(String(port));

/**
 * Starts the app as `app` says, in the worktree the checks ran in: argv only, its folder confined to the repo, the
 * checks' allowlisted environment plus `PORT`, its own process group so stopping it stops what it started. Output
 * goes to `logFile`, capped at 1 MB. A start that can't happen is a string saying why.
 */
export function startApp(o: {
  app: AppSpec;
  repoRoot: string;
  port: number;
  logFile: string;
  envNames?: string[];
}): RunningApp | string {
  const cwd = confinedCwd(o.repoRoot, o.app.cwd);
  if (!cwd) return `app.cwd "${o.app.cwd}" is not a folder inside the repo`;
  const argv = o.app.start.map((a) => withPort(a, o.port));
  const leadsOut = toolPathRefusal({ argv0: argv[0], root: o.repoRoot, cwd });
  if (leadsOut) return leadsOut;
  const { env } = checkEnv(process.env, o.envNames);
  mkdirSync(path.dirname(o.logFile), { recursive: true });
  const log = createWriteStream(o.logFile);
  let written = 0;
  const keep = (b: Buffer) => {
    if (written >= MAX_APP_LOG) return;
    log.write(b.subarray(0, MAX_APP_LOG - written));
    written += b.length;
  };
  const child = spawn(argv[0], argv.slice(1), {
    cwd,
    env: { ...env, PORT: String(o.port) },
    shell: false,
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  let ended = false;
  const exited = new Promise<string>((resolve) => {
    child.on('error', (e) => resolve(`the app could not start: ${e.message}`));
    child.on('exit', (code, signal) => {
      ended = true;
      log.end();
      resolve(`the app exited (${signal ?? `code ${code}`}) before its flows were walked`);
    });
  });
  const stop = async () => {
    if (!child.pid || ended) return;
    killTree(child.pid, 'SIGTERM');
    const grace = new Promise((r) => setTimeout(r, STOP_GRACE_MS).unref());
    await Promise.race([exited, grace]);
    if (!ended) killTree(child.pid, 'SIGKILL');
  };
  return { exited, stop };
}
