import { shellLine } from '@teamtrail/core';

/**
 * The command that starts a trail in the agent: for Claude Code one line that opens it in this repo on `/scout
 * resume <trail>`; for Codex the line to paste once it is open, since its custom prompts are typed in its chat.
 */
export function resumeCommand(target: 'claude' | 'codex', trail: string): string {
  if (target === 'codex') return `/prompts:scout resume ${trail}`;
  return shellLine(['claude', `/scout resume ${trail}`]);
}
