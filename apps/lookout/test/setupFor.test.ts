import { describe, expect, it } from 'vitest';
import { SETUP_DONE, setupPatch, setupStepFor } from '../src/features/setup/setupFor';

describe('setup kept per project', () => {
  it('opens for someone onboarded before the wizard, with nothing recorded', () => {
    expect(setupStepFor({}, 'abc123')).toBe('checks');
  });

  it('waits until the project is known', () => {
    expect(setupStepFor({}, undefined)).toBeUndefined();
  });

  it('stays closed where it was finished or put off, and opens in another repo', () => {
    const prefs = setupPatch({}, 'abc123', undefined);
    expect(prefs.setup).toEqual({ abc123: SETUP_DONE });
    expect(setupStepFor(prefs, 'abc123')).toBeUndefined();
    expect(setupStepFor(prefs, 'def456')).toBe('checks');
  });

  it('resumes each project at its own step', () => {
    const prefs = setupPatch({ setup: { abc123: SETUP_DONE } }, 'def456', 'agent');
    expect(setupStepFor(prefs, 'def456')).toBe('agent');
    expect(setupStepFor(prefs, 'abc123')).toBeUndefined();
  });

  it("takes 0.86.0's single step for a project with no record, and clears it on the first move", () => {
    expect(setupStepFor({ setupStep: 'branches' }, 'abc123')).toBe('branches');
    expect(setupPatch({}, 'abc123', 'slack').setupStep).toBeUndefined();
  });

  it('reads a step another version saved as the first', () => {
    expect(setupStepFor({ setup: { abc123: 'tour' } }, 'abc123')).toBe('checks');
  });
});
