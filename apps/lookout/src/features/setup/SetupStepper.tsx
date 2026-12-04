import { SETUP_STEPS, STEP_NAMES, type SetupStep } from './setupSteps';
import type { SetupDone } from './useSetupDone';

/**
 * The wizard's place: every step by name, the current one marked, and a green tick on each step that is set up
 * in this repo now. A step only clicked past stays plain: Next is not the same as done.
 */
export function SetupStepper({ step, done }: { step: SetupStep; done: SetupDone }) {
  const all = ['tracker', ...SETUP_STEPS] as const;
  const at = all.indexOf(step);
  return (
    <ol className="setup-stepper" aria-label={`Step ${at + 1} of ${all.length}`}>
      {all.map((s, i) => (
        <li key={s} className={classOf(i, at, done[s])} aria-current={i === at ? 'step' : undefined}>
          {done[s] && (
            <span className="setup-tick" aria-label="set up">
              ✓
            </span>
          )}
          {STEP_NAMES[s]}
        </li>
      ))}
    </ol>
  );
}

function classOf(i: number, at: number, set: boolean): string | undefined {
  const names = [set && 'set', i < at && 'passed', i === at && 'on'].filter(Boolean);
  return names.length ? names.join(' ') : undefined;
}
