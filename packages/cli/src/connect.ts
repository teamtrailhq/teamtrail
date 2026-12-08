import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { BRAND, shellLine } from '@teamtrail/core';
import { configDir } from '@teamtrail/core/bridge';
import { autoRegister } from '@teamtrail/core/node';
import SCOUT_COMMAND from '../commands/scout.md';
import { writeIfChanged } from './files';
import { applySandbox } from './protect/applySandbox';
import { claudeLocalSettings } from './protect/claudeLocalSettings';
import { protectConfig } from './protect/protectConfig';
import type { SandboxChoice } from './protect/sandboxChoice';
import { sandboxLines } from './protect/sandboxLines';
import type { SelfCommand } from './selfCommand';
import { wrapSummaryLine } from './summaryWrap';
import { installClaudeHook } from './usage/hook';

export type ConnectTarget = 'claude' | 'codex';
type Print = (s: string) => void;
type CliResult = { status: number | null; out: string; missing: boolean };
export type RunCli = (bin: string, args: string[]) => CliResult | Promise<CliResult>;

export interface ConnectOptions {
  cwd: string;
  dir?: string;
  noRegister?: boolean;
  /** How the agent starts this CLI again (selfCommand.ts): pinned to this version, or this local build. */
  self: SelfCommand;
  print?: Print;
  /** Test seam: the agent's own CLI. */
  run?: RunCli;
  /** Keep Teamtrail's config folder out of the agent's reach in its own settings; false is `--no-protect-config`. */
  protectConfig?: boolean;
  /** Claude Code's sandbox for this project, as chosen before connecting (sandboxChoice.ts); unset is no terminal. */
  sandbox?: SandboxChoice;
}

/**
 * The agent's own CLI, run without blocking: the Lookout runs connect for its Connect button, and a slow or hung
 * `claude` must never stop it answering. Stopped after a minute, as a failure.
 */
const runCli =
  (cwd: string): RunCli =>
  (bin, args) =>
    new Promise((resolve) => {
      let out = '';
      const child = spawn(bin, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 });
      child.stdout.on('data', (c: Buffer) => void (out += c.toString('utf8')));
      child.stderr.on('data', (c: Buffer) => void (out += c.toString('utf8')));
      child.once('error', (e: NodeJS.ErrnoException) =>
        resolve({ status: null, out: out.trim(), missing: e.code === 'ENOENT' }),
      );
      child.once('close', (status) => resolve({ status, out: out.trim(), missing: false }));
    });

/** The command an agent runs to start the server; `--dir` only when the tracker folder is not the default. */
export function serverCommand(self: SelfCommand, dir?: string) {
  return [self.command, ...self.args, 'mcp', ...(dir && dir !== BRAND.dataDir ? ['--dir', dir] : [])];
}

const PAD = ' '.repeat(18);

function versionLine(self: SelfCommand, target: ConnectTarget) {
  if (!self.pinned)
    return `  Version         this local build (${shellLine([self.command, ...self.args])}), not a published version: nothing is fetched from npm. Run connect again if it moves`;
  return [
    `  Version         pinned to ${self.pinned}`,
    `${PAD}Agents start exactly this version, not the newest on npm. A Lookout of another version connects them to its own.`,
    `${PAD}To update by hand: npx -y ${BRAND.npm}@<version> connect ${target}`,
  ].join('\n');
}

/** How connecting went: `missing` when the agent's own CLI isn't on PATH, so nothing was registered with it. */
export type ConnectOutcome = 'registered' | 'missing' | 'failed';

/** The terminal's own print: lines wrapped to its width (at most 100), so notes stay under their row. */
function printWrapped(s: string) {
  const width = Math.min(process.stdout.columns || 100, 100);
  for (const line of s.split('\n')) {
    for (const part of wrapSummaryLine(line, width)) process.stdout.write(`${part}\n`);
  }
}

/** `teamtrail connect claude|codex`: register the MCP server with the agent and install the `/scout` command. */
export async function runConnect(target: ConnectTarget, opts: ConnectOptions): Promise<ConnectOutcome> {
  const print = opts.print ?? printWrapped;
  const project = autoRegister({
    configDir: configDir(),
    root: path.resolve(opts.cwd, opts.dir ?? BRAND.dataDir),
    optOut: opts.noRegister,
  });
  if (project) print(`  Project         ${project.name} · listed in the Lookout's All projects (${project.id})`);
  const o = { ...opts, print, run: opts.run ?? runCli(opts.cwd) };
  const outcome = target === 'claude' ? await connectClaude(o) : await connectCodex(o);
  print(versionLine(opts.self, target));
  const guarded = protectConfig(target, { print, enabled: opts.protectConfig });
  if (target === 'claude' && guarded !== undefined) {
    const result = applySandbox({ cwd: opts.cwd, choice: opts.sandbox ?? 'no-tty' });
    for (const l of sandboxLines({ result, cwd: opts.cwd, guarded })) print(l);
  }
  const prefix = target === 'claude' ? '/scout' : '/prompts:scout';
  const where = target === 'claude' ? 'Claude Code' : 'Codex';
  print(`\n  In ${where}: ${prefix} new "<idea>", ${prefix} resume, ${prefix} status, ${prefix} inbox`);
  return outcome;
}

type Ready = ConnectOptions & { print: Print; run: RunCli };

/** Registers the server with Claude Code; an earlier registration (an older version) is replaced. */
async function registerClaude(o: Ready, server: string[]): Promise<{ line: string; outcome: ConnectOutcome }> {
  const add = ['mcp', 'add', BRAND.slug, '--', ...server];
  const shown = `claude mcp add ${BRAND.slug} -- ${shellLine(server)}`;
  const first = await o.run('claude', add);
  if (first.missing) return { line: `Claude Code not found on PATH. Run: ${shown}`, outcome: 'missing' };
  if (first.status === 0) return { line: `registered · ${shown}`, outcome: 'registered' };
  if (!/already exists/i.test(first.out))
    return { line: `not registered (${first.out || `exit ${first.status}`}). Run: ${shown}`, outcome: 'failed' };
  await o.run('claude', ['mcp', 'remove', BRAND.slug]);
  const again = await o.run('claude', add);
  if (again.status === 0) return { line: `updated · ${shown}`, outcome: 'registered' };
  const line = `not updated (${again.out || `exit ${again.status}`}). Run: claude mcp remove ${BRAND.slug}, then ${shown}`;
  return { line, outcome: 'failed' };
}

async function connectClaude(o: Ready): Promise<ConnectOutcome> {
  const file = path.join(o.cwd, '.claude', 'commands', 'scout.md');
  o.print(`  /scout command   ${writeIfChanged(file, SCOUT_COMMAND)} · ${path.relative(o.cwd, file)}`);
  const registered = await registerClaude(o, serverCommand(o.self, o.dir));
  o.print(`  MCP server      ${registered.line}`);
  const settings = claudeLocalSettings(o.cwd);
  o.print(
    `  Usage hook      ${installClaudeHook(settings, o.dir, o.self)} · ${path.relative(o.cwd, settings)} (SessionStart: tokens and cost come from the session transcript)`,
  );
  return registered.outcome;
}

async function connectCodex(o: Ready): Promise<ConnectOutcome> {
  const home = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
  const file = path.join(home, 'prompts', 'scout.md');
  o.print(`  /scout prompt    ${writeIfChanged(file, SCOUT_COMMAND)} · ${file}`);
  const [command, ...args] = serverCommand(o.self, o.dir);
  // Codex passes MCP servers only a few env vars; a custom CODEX_HOME must be forwarded for the rollout logs to be found.
  const env = process.env.CODEX_HOME ? ['--env', `CODEX_HOME=${process.env.CODEX_HOME}`] : [];
  const r = await o.run('codex', ['mcp', 'add', BRAND.slug, ...env, '--', command, ...args]);
  const config = path.join(home, 'config.toml');
  if (r.missing) o.print(`  MCP server      Codex not found on PATH. Add this to ${config}:`);
  else if (r.status === 0)
    o.print(`  MCP server      registered · codex mcp add ${BRAND.slug} -- ${shellLine([command, ...args])}`);
  else o.print(`  MCP server      not registered. Add it to ${config} (below).`);
  o.print(`  Usage           read from Codex session logs in ${path.join(home, 'sessions')} (nothing to install)`);
  o.print(
    `\n  [mcp_servers.${BRAND.slug}]\n  command = ${JSON.stringify(command)}\n  args = [${args.map((a) => JSON.stringify(a)).join(', ')}]\n  tool_timeout_sec = 900` +
      (process.env.CODEX_HOME ? `\n  env = { CODEX_HOME = ${JSON.stringify(process.env.CODEX_HOME)} }` : ''),
  );
  if (r.missing) return 'missing';
  return r.status === 0 ? 'registered' : 'failed';
}
