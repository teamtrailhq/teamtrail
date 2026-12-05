/** The setup wizard's steps after the tracker, in order. The tracker comes first, in Onboarding, which reloads the page. */
export const SETUP_STEPS = ['checks', 'agent', 'trail'] as const;

export type SetupStep = (typeof SETUP_STEPS)[number];

/** Every step's name on the stepper. */
export const STEP_NAMES: Record<SetupStep, string> = {
  checks: 'Checks',
  agent: 'Your agent',
  trail: 'First trail',
};

/** The step after `step`, or undefined after the last one. */
export function stepAfter(step: SetupStep): SetupStep | undefined {
  return SETUP_STEPS[SETUP_STEPS.indexOf(step) + 1];
}

/** The step before `step`, or undefined on the first one (the tracker is changed in Settings, not here). */
export function stepBefore(step: SetupStep): SetupStep | undefined {
  const i = SETUP_STEPS.indexOf(step);
  return i > 0 ? SETUP_STEPS[i - 1] : undefined;
}

/** A saved step from an older version: its branches and Slack steps moved to Settings, so they read as the agent's. */
export function knownStep(step: string | undefined): SetupStep | undefined {
  if (step === undefined) return undefined;
  if (step === 'branches' || step === 'slack') return 'agent';
  return (SETUP_STEPS as readonly string[]).includes(step) ? (step as SetupStep) : SETUP_STEPS[0];
}
