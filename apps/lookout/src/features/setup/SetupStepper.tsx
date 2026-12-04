import { SETUP_STEPS, STEP_NAMES, type SetupStep } from './setupSteps';

/** The wizard's place: every step by name, the ones behind it (done or skipped) plain, the current one marked. */
export function SetupStepper({ step }: { step: SetupStep }) {
  const all = ['tracker', ...SETUP_STEPS] as const;
  const at = all.indexOf(step);
  return (
    <ol className="setup-stepper" aria-label={`Step ${at + 1} of ${all.length}`}>
      {all.map((s, i) => (
        <li key={s} className={placeOf(i, at)} aria-current={i === at ? 'step' : undefined}>
          {STEP_NAMES[s]}
        </li>
      ))}
    </ol>
  );
}

/** A step behind the current one was passed (done or skipped); the current one is on. */
function placeOf(i: number, at: number): string | undefined {
  if (i < at) return 'done';
  if (i === at) return 'on';
  return undefined;
}
