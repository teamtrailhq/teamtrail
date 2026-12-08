import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { runConnect } from '../src/connect';
import { selfCommand } from '../src/selfCommand';

vi.mock('../commands/scout.md', () => ({ default: '# /scout' }));

/*
 * Connect replaces Claude Code's registration in steps (add, remove, add), each awaited. Two connects at once (two
 * tabs, the Lookout following its version while Connect is clicked) used to interleave them: A removes, B's remove
 * finds nothing, A adds, B's add says "already exists", and B reported a failure though Claude Code was registered.
 */
let cwd: string;
const before = { ...process.env };
beforeEach(() => {
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-connect-once-'));
  process.env.TEAMTRAIL_CONFIG_DIR = path.join(cwd, 'config');
});
afterEach(() => {
  process.env = { ...before };
  fs.rmSync(cwd, { recursive: true, force: true });
});

const self = selfCommand({ version: '0.25.0', file: '/Users/a/.npm/_npx/abc/node_modules/teamtrail/dist/cli.js' });

it('two connects at once both register, one after the other', async () => {
  let registered = true;
  const steps: string[] = [];
  const run = async (_bin: string, args: string[]) => {
    await new Promise((r) => setTimeout(r, 5));
    steps.push(args[1]!);
    if (args[1] === 'remove') {
      registered = false;
      return { status: 0, out: '', missing: false };
    }
    if (registered) return { status: 1, out: 'MCP server teamtrail already exists', missing: false };
    registered = true;
    return { status: 0, out: '', missing: false };
  };
  const connect = () => runConnect('claude', { cwd, noRegister: true, self, print: () => undefined, run });
  expect(await Promise.all([connect(), connect()])).toEqual(['registered', 'registered']);
  expect(steps).toEqual(['add', 'remove', 'add', 'add', 'remove', 'add']);
});

it('a connect that fails lets the next one run', async () => {
  let first = true;
  const run = async () => {
    if (first) {
      first = false;
      throw new Error('claude crashed');
    }
    return { status: 0, out: '', missing: false };
  };
  const connect = () => runConnect('claude', { cwd, noRegister: true, self, print: () => undefined, run });
  const [a, b] = await Promise.allSettled([connect(), connect()]);
  expect(a.status).toBe('rejected');
  expect(b).toEqual({ status: 'fulfilled', value: 'registered' });
});
