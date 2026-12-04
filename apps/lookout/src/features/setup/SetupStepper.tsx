import { SETUP_STEPS, STEP_NAMES, type SetupStep } from './setupSteps';
import type { SetupDone } from './useSetupDone';

/**
 * The wizard's place: every step by name, the current one marked, and a green tick on each step that is set up
 * in this repo now. A step only clicked past stays plain: Next is not the same as done. Every step is a button, so
 * any choice can be seen and changed again: a setup step opens in place, the tracker in Settings.
 */
export function SetupStepper(props: {
  step: SetupStep;
  done: SetupDone;
  onStep: (step: SetupStep | 'tracker') => void;
}) {
  const { step, done } = props;
  const all = ['tracker', ...SETUP_STEPS] as const;
  const at = all.indexOf(step);
  return (
    <ol className="setup-stepper" aria-label={`Step ${at + 1} of ${all.length}`}>
      {all.map((s, i) => (
        <li key={s} className={classOf(i, at, done[s])}>
          <button
            type="button"
            aria-current={i === at ? 'step' : undefined}
            title={s === 'tracker' ? 'Change the tracker in Settings' : undefined}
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

function classOf(i: number, at: number, set: boolean): string | undefined {
  const names = [set && 'set', i < at && 'passed', i === at && 'on'].filter(Boolean);
  return names.length ? names.join(' ') : undefined;
}
