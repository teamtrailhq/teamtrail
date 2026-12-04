import { describe, expect, it } from 'vitest';
import { knownStep, SETUP_STEPS, STEP_NAMES, stepAfter, stepBefore } from '../src/features/setup/setupSteps';

describe('setup steps', () => {
  it('runs checks, branches, the agent, then Slack, and Done after the last', () => {
    expect([...SETUP_STEPS]).toEqual(['checks', 'branches', 'agent', 'slack']);
    expect(stepAfter('checks')).toBe('branches');
    expect(stepAfter('slack')).toBeUndefined();
  });

  it('has no Back from the first step: the tracker is changed in Settings', () => {
    expect(stepBefore('checks')).toBeUndefined();
    expect(stepBefore('agent')).toBe('branches');
  });

  it('reads a saved step this version does not know as the first, and none as none', () => {
    expect(knownStep(undefined)).toBeUndefined();
    expect(knownStep('slack')).toBe('slack');
    expect(knownStep('models')).toBe('checks');
  });

  it('names every step on the stepper, the tracker first', () => {
    expect(Object.keys(STEP_NAMES)).toEqual(['tracker', ...SETUP_STEPS]);
  });
});
