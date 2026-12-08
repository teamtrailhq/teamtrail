import { spawn } from 'node:child_process';

/** What the agent's own CLI said: its exit status, its output and whether it was found at all. */
export type CliResult = { status: number | null; out: string; missing: boolean };

/** Runs the agent's own CLI (`claude`, `codex`) with these arguments. */
export type RunCli = (bin: string, args: string[]) => CliResult | Promise<CliResult>;

/**
 * The agent's own CLI, run without blocking: the Lookout runs connect for its Connect button, and a slow or hung
 * `claude` must never stop it answering. Stopped after a minute, as a failure. Its output is decoded as one text,
 * so a character split between two chunks reads whole in the summary.
 */
export const connectCli =
  (cwd: string): RunCli =>
  (bin, args) =>
    new Promise((resolve) => {
      let out = '';
      const child = spawn(bin, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 });
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (c: string) => void (out += c));
      child.stderr.on('data', (c: string) => void (out += c));
      child.once('error', (e: NodeJS.ErrnoException) =>
        resolve({ status: null, out: out.trim(), missing: e.code === 'ENOENT' }),
      );
      child.once('close', (status) => resolve({ status, out: out.trim(), missing: false }));
    });
