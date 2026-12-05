import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Which agents `teamtrail connect` set up for this repo: Claude Code per repo, Codex per machine. */
export interface AgentsSetUp {
  claude: boolean;
  codex: boolean;
}

const isFile = (p: string) => fs.statSync(p, { throwIfNoEntry: false })?.isFile() === true;

/**
 * Read from what `connect` leaves behind (connect.ts), so setup remembers a Connect made earlier or in a terminal: the
 * repo's `.claude/commands/scout.md` for Claude Code, `$CODEX_HOME/prompts/scout.md` for Codex. Nothing is run.
 */
export function agentsSetUp(cwd: string): AgentsSetUp {
  const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
  return {
    claude: isFile(path.join(cwd, '.claude', 'commands', 'scout.md')),
    codex: isFile(path.join(codexHome, 'prompts', 'scout.md')),
  };
}
