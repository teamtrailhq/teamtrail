import type { Prefs } from '../../lib/prefs';
import { knownStep, SETUP_STEPS, type SetupStep } from './setupSteps';

/** What a project's record holds once setup there is done or put off. */
export const SETUP_DONE = 'done';

/**
 * Where setup stands for one project in this browser: undefined once done or put off there, else the step to show.
 * A project with no record starts at the first step, so an upgrade or a second repo gets the wizard too; the
 * single `setupStep` of 0.86.0 is still honoured for a project with none. Undefined until the project is known.
 */
export function setupStepFor(prefs: Pick<Prefs, 'setup' | 'setupStep'>, project: string | undefined) {
  if (!project) return undefined;
  const saved = prefs.setup?.[project];
  if (saved === SETUP_DONE) return undefined;
  if (saved) return knownStep(saved);
  return knownStep(prefs.setupStep) ?? SETUP_STEPS[0];
}

/** The prefs change that moves one project's setup to `step`, or marks it done with undefined. */
export function setupPatch(prefs: Pick<Prefs, 'setup'>, project: string, step: SetupStep | undefined): Partial<Prefs> {
  return { setup: { ...prefs.setup, [project]: step ?? SETUP_DONE }, setupStep: undefined };
}
