import { describe, expect, it } from 'vitest';
import { SETUP_DONE, SETUP_PUT_OFF, setupPatch, setupStepFor } from '../src/features/setup/setupFor';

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
    expect(setupStepFor({ setupStep: 'branches' }, 'abc123')).toBe('agent');
    expect(setupPatch({}, 'abc123', 'trail').setupStep).toBeUndefined();
  });

  it('reads a step another version saved as the first', () => {
    expect(setupStepFor({ setup: { abc123: 'tour' } }, 'abc123')).toBe('checks');
  });

  it('opens again where it was done once the tracker folder is made anew (no trails, no checks file)', () => {
    const done = { setup: { abc123: SETUP_DONE } };
    expect(setupStepFor(done, 'abc123', { fresh: true })).toBe('checks');
    expect(setupStepFor(done, 'abc123', { fresh: false })).toBeUndefined();
  });

  it('stays closed when put off in a project with nothing set up, so the next load does not reopen it', () => {
    const prefs = setupPatch({}, 'abc123', undefined, true);
    expect(prefs.setup).toEqual({ abc123: SETUP_PUT_OFF });
    expect(setupStepFor(prefs, 'abc123', { fresh: true })).toBeUndefined();
    expect(setupPatch({}, 'abc123', undefined, false).setup).toEqual({ abc123: SETUP_DONE });
  });

  it('opens at the checks where an earlier page left it part-way and nothing is set up now', () => {
    const left = { setup: { abc123: 'agent' } };
    expect(setupStepFor(left, 'abc123', { fresh: true })).toBe('checks');
    expect(setupStepFor(left, 'abc123', { fresh: false })).toBe('agent');
  });

  it('keeps a step moved to on this page, so a skipped check step stays skipped', () => {
    const skipped = setupPatch({}, 'abc123', 'agent', true);
    expect(setupStepFor(skipped, 'abc123', { fresh: true, movedHere: true })).toBe('agent');
  });
});
