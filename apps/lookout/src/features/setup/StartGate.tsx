import type { SetupStep } from './setupSteps';

const NAMES: Record<'checks' | 'agent', string> = { checks: 'What must pass', agent: 'Your agent' };

/**
 * Why Start the trail waits: the setup steps not green yet, each a link to its step. Going to the trail stays open,
 * so nothing here blocks the person, only the agent's start.
 */
export function StartGate(props: { missing: ('checks' | 'agent')[]; onStep: (s: SetupStep) => void }) {
  if (!props.missing.length) return null;
  return (
    <p className="setup-live" role="status">
      Start the trail once {props.missing.length === 1 ? 'this step is' : 'these steps are'} green:{' '}
      {props.missing.map((s, i) => (
        <span key={s}>
          {i > 0 && ' and '}
          <button type="button" className="d-more" onClick={() => props.onStep(s)}>
            {NAMES[s]}
          </button>
        </span>
      ))}
      .
    </p>
  );
}
