import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { agentsSetUp } from '../src/serve/connectAgent/agentsSetUp';

const made: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});
const folder = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-agents-set-up-'));
  made.push(d);
  return d;
};
const put = (file: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '# /scout\n');
};

it('remembers a Connect made earlier: Claude Code by the repo’s /scout command, Codex by its prompt', () => {
  const repo = folder();
  const codex = folder();
  vi.stubEnv('CODEX_HOME', codex);
  expect(agentsSetUp(repo)).toEqual({ claude: false, codex: false });
  put(path.join(repo, '.claude', 'commands', 'scout.md'));
  expect(agentsSetUp(repo)).toEqual({ claude: true, codex: false });
  put(path.join(codex, 'prompts', 'scout.md'));
  expect(agentsSetUp(repo)).toEqual({ claude: true, codex: true });
});

it('a folder where the command file should be is not a Connect', () => {
  const repo = folder();
  vi.stubEnv('CODEX_HOME', folder());
  fs.mkdirSync(path.join(repo, '.claude', 'commands', 'scout.md'), { recursive: true });
  expect(agentsSetUp(repo).claude).toBe(false);
});
