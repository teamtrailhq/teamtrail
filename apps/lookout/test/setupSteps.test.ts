import { describe, expect, it } from 'vitest';
import { knownStep, SETUP_STEPS, STEP_NAMES, stepAfter, stepBefore } from '../src/features/setup/setupSteps';

describe('setup steps', () => {
  it('runs checks, the agent, then the first trail, and Done after the last', () => {
    expect([...SETUP_STEPS]).toEqual(['checks', 'agent', 'trail']);
    expect(stepAfter('checks')).toBe('agent');
    expect(stepAfter('trail')).toBeUndefined();
  });

  it('has no Back from the first step: the tracker is changed in Settings', () => {
    expect(stepBefore('checks')).toBeUndefined();
    expect(stepBefore('trail')).toBe('agent');
  });

  it('reads an older step that moved to Settings as the agent, one it does not know as the first, and none as none', () => {
    expect(knownStep(undefined)).toBeUndefined();
    expect(knownStep('trail')).toBe('trail');
    expect(knownStep('branches')).toBe('agent');
    expect(knownStep('slack')).toBe('agent');
    expect(knownStep('models')).toBe('checks');
  });

  it('names every step on the stepper', () => {
    expect(Object.keys(STEP_NAMES)).toEqual([...SETUP_STEPS]);
  });
});
