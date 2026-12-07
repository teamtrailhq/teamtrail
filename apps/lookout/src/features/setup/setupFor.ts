import type { Prefs } from '../../lib/prefs';
import { knownStep, SETUP_STEPS, type SetupStep } from './setupSteps';

/** What a project's record holds once setup there is done or put off. */
export const SETUP_DONE = 'done';

/** Setup put off while the project had nothing set up: it stays closed, even though the project still looks new. */
export const SETUP_PUT_OFF = 'put-off';

/**
 * Where setup stands for one project in this browser: undefined once done or put off there, else the step to show.
 * A project with no record starts at the first step, so an upgrade or a second repo gets the wizard too; the
 * single `setupStep` of 0.86.0 is still honoured for a project with none. Undefined until the project is known.
 * `fresh`: the project has nothing set up (no trail, no checks file), so a `done` from before was for a tracker
 * folder that was deleted since (the project's id is its path): setup opens again at the first step. So does a step
 * saved part-way by an earlier page (`movedHere` false): the checks and trail it stood on may be gone, and the checks
 * come first. A step moved to on this page stands, so a skipped one stays skipped.
 */
export function setupStepFor(
  prefs: Pick<Prefs, 'setup' | 'setupStep'>,
  project: string | undefined,
  o: { fresh?: boolean; movedHere?: boolean } = {},
): SetupStep | undefined {
  if (!project) return undefined;
  const saved = prefs.setup?.[project];
  if (saved === SETUP_PUT_OFF) return undefined;
  if (saved === SETUP_DONE) return o.fresh ? SETUP_STEPS[0] : undefined;
  if (saved && o.fresh && !o.movedHere) return SETUP_STEPS[0];
  if (saved) return knownStep(saved);
  return knownStep(prefs.setupStep) ?? SETUP_STEPS[0];
}

/**
 * The prefs change that moves one project's setup to `step`, or closes it with undefined: `done`, or `put-off` when
 * the project has nothing set up yet (`fresh`), so closing it then isn't undone by the next load.
 */
export function setupPatch(
  prefs: Pick<Prefs, 'setup'>,
  project: string,
  step: SetupStep | undefined,
  fresh = false,
): Partial<Prefs> {
  const closed = fresh ? SETUP_PUT_OFF : SETUP_DONE;
  return { setup: { ...prefs.setup, [project]: step ?? closed }, setupStep: undefined };
}
