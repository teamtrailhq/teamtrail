import { SETUP_STEPS, STEP_NAMES, type SetupStep } from './setupSteps';
import type { SetupDone } from './useSetupDone';

/**
 * The wizard's place: a bar per step (the current one in the accent, a set-up one green) and its name under it,
 * ticked when it is set up in this repo now. Each name is a button, so any step can be seen and changed again.
 */
export function SetupStepper(props: { step: SetupStep; done: SetupDone; onStep: (step: SetupStep) => void }) {
  const { step, done } = props;
  const at = SETUP_STEPS.indexOf(step);
  return (
    <ol className="setup-stepper" aria-label={`Step ${at + 1} of ${SETUP_STEPS.length}`}>
      {SETUP_STEPS.map((s, i) => (
        <li key={s} className={classOf(i === at, done[s])}>
          <span className="setup-bar" aria-hidden="true" />
          <button
            type="button"
            aria-current={i === at ? 'step' : undefined}
            onClick={() => i !== at && props.onStep(s)}
          >
            {done[s] && (
              <span className="setup-tick" aria-label="set up">
                ✓
              </span>
            )}
            {STEP_NAMES[s]}
          </button>
        </li>
      ))}
    </ol>
  );
}

const classOf = (on: boolean, set: boolean) => [on && 'on', set && 'set'].filter(Boolean).join(' ') || undefined;
