/** What a background run starts: a program and its argv, never a shell line. */
export interface RunCommand {
  file: string;
  args: string[];
}

/** The models a person may pick for Start the trail: Claude Code's aliases for the latest of each, or its own default. */
export const RUN_MODELS = ['opus', 'sonnet', 'haiku'] as const;
export type RunModel = (typeof RUN_MODELS)[number];

export const isRunModel = (v: unknown): v is RunModel => RUN_MODELS.includes(v as RunModel);

/**
 * Claude Code, headless, on `/scout resume <trail>`: its auto permission mode, and anything that would still ask is
 * refused rather than waiting for a prompt nobody sees (`--permission-prompts none`). The project's own settings
 * apply as they would in a terminal, Claude Code's sandbox included. Its stream goes to the run's log. `model`, when
 * the person picked one, is passed as `--model`; else Claude Code uses its own default.
 */
export const claudeRun = (trail: string, model?: RunModel): RunCommand => ({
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
    ...(model ? ['--model', model] : []),
  ],
});
