/** The setup wizard's steps after the tracker, in order. The tracker comes first, in Onboarding, which reloads the page. */
export const SETUP_STEPS = ['checks', 'branches', 'agent', 'slack'] as const;

export type SetupStep = (typeof SETUP_STEPS)[number];

/** Every step's name on the stepper, the tracker included. */
export const STEP_NAMES: Record<SetupStep | 'tracker', string> = {
  tracker: 'Tracker',
  checks: 'Checks',
  branches: 'Branches',
  agent: 'Your agent',
  slack: 'Slack',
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

/** A saved step a newer or older version doesn't know reads as the first. */
export function knownStep(step: string | undefined): SetupStep | undefined {
  if (step === undefined) return undefined;
  return (SETUP_STEPS as readonly string[]).includes(step) ? (step as SetupStep) : SETUP_STEPS[0];
}
