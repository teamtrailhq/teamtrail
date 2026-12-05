/** What a background run starts: a program and its argv, never a shell line. */
export interface RunCommand {
  file: string;
  args: string[];
}

/**
 * Claude Code, headless, on `/scout resume <trail>`: its auto permission mode, and anything that would still ask is
 * refused rather than waiting for a prompt nobody sees (`--permission-prompts none`). The project's own settings
 * apply as they would in a terminal, Claude Code's sandbox included. Its stream goes to the run's log.
 */
export const claudeRun = (trail: string): RunCommand => ({
  file: 'claude',
  args: [
    '-p',
    `/scout resume ${trail}`,
    '--permission-mode',
    'auto',
    '--permission-prompts',
    'none',
    '--output-format',
    'stream-json',
    '--verbose',
  ],
});
