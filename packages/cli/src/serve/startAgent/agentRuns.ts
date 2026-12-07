import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureLocalDir } from '@teamtrail/core/bridge';
import { lastText, runStart } from './lastText';
import type { RunCommand, RunModel } from './runCommand';

/** One agent the Lookout started in the background, as the page shows it. */
export interface AgentRunView {
  id: string;
  trail: string;
  /** `stopped`: by the person's Stop or the Lookout closing; `failed`: it ended with an error. */
  state: 'running' | 'stopping' | 'finished' | 'stopped' | 'failed';
  startedAt: string;
  endedAt?: string;
  exitCode?: number | null;
  /** The agent's latest words, one line. */
  last?: string;
  /** Where its full output is kept, relative to the tracker folder. */
  log: string;
  /** The model it runs on, once Claude Code said so. */
  model?: string;
  /** How it is paid for, once Claude Code said so: a Claude plan (spend is an estimate) or an API key. */
  billing?: 'plan' | 'api';
}

interface Run extends AgentRunView {
  child?: ChildProcess;
  stopAsked?: boolean;
}

const KEEP = 40;
const KILL_AFTER_MS = 5000;

/**
 * The agents this Lookout runs in the background, several on a trail when it was started with a crew (crewRunner.ts): each its own process group, so Stop ends
 * the agent and what it started; its output in `.agents/agent-runs/<id>.log` (local only). Kept in memory: when
 * the Lookout stops, it stops them (`stopAll`), so no run outlives the page that shows it.
 */
export class AgentRuns {
  private runs: Run[] = [];

  constructor(private o: { cwd: string; root: string; command: (trail: string, model?: RunModel) => RunCommand }) {}

  list(): AgentRunView[] {
    return this.runs.map(({ child: _c, stopAsked: _s, ...view }) => view);
  }

  /** The trail's runs, newest first. */
  onTrail(trail: string): AgentRunView[] {
    return this.list().filter((r) => r.trail === trail);
  }

  running(trail: string) {
    return this.runs.find((r) => r.trail === trail && (r.state === 'running' || r.state === 'stopping'));
  }

  start(trail: string, model?: RunModel): AgentRunView {
    const id = `${trail}-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
    const dir = path.join(this.o.root, '.agents', 'agent-runs');
    ensureLocalDir(path.join(this.o.root, '.agents'));
    fs.mkdirSync(dir, { recursive: true });
    const log = path.join('.agents', 'agent-runs', `${id}.log`);
    const out = fs.openSync(path.join(this.o.root, log), 'a');
    const run: Run = { id, trail, state: 'running', startedAt: new Date().toISOString(), log };
    const { file, args } = this.o.command(trail, model);
    const child = spawn(file, args, { cwd: this.o.cwd, detached: true, stdio: ['ignore', 'pipe', out] });
    fs.closeSync(out);
    run.child = child;
    this.follow(run, child);
    this.runs = [run, ...this.runs].slice(0, KEEP);
    return this.list().find((r) => r.id === id)!;
  }

  private follow(run: Run, child: ChildProcess) {
    const file = path.join(this.o.root, run.log);
    let rest = '';
    child.stdout?.on('data', (c: Buffer) => {
      fs.appendFileSync(file, c);
      const lines = (rest + c.toString('utf8')).split('\n');
      rest = lines.pop() ?? '';
      for (const l of lines) {
        const start = run.billing ? undefined : runStart(l);
        if (start) Object.assign(run, start);
        run.last = lastText(l) ?? run.last;
      }
    });
    const end = (code: number | null, why?: string) => {
      if (run.state !== 'running' && run.state !== 'stopping') return;
      run.endedAt = new Date().toISOString();
      run.exitCode = code;
      run.child = undefined;
      if (why) run.last = why;
      if (run.stopAsked) run.state = 'stopped';
      else run.state = code === 0 ? 'finished' : 'failed';
    };
    child.on('error', () => end(null, 'Claude Code couldn’t be started: is `claude` on your PATH?'));
    child.on('exit', (code) => end(code));
  }

  stop(id: string): boolean {
    const run = this.runs.find((r) => r.id === id);
    if (!run?.child || run.state !== 'running') return false;
    run.stopAsked = true;
    run.state = 'stopping';
    const child = run.child;
    signal(child, 'SIGTERM');
    setTimeout(() => run.child === child && signal(child, 'SIGKILL'), KILL_AFTER_MS).unref();
    return true;
  }

  stopAll() {
    for (const r of this.runs) if (r.state === 'running') this.stop(r.id);
  }
}

/** The whole process group: the agent and whatever it started (its MCP server, a test run). */
function signal(child: ChildProcess, sig: NodeJS.Signals) {
  try {
    if (child.pid) process.kill(-child.pid, sig);
  } catch {
    child.kill(sig);
  }
}
