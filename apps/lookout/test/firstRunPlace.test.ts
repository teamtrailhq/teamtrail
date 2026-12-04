import type { ReadinessFinding } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { firstRunPlace } from '../src/features/readiness/firstRunPlace';
import { SETTINGS_GROUPS } from '../src/features/settings/settingsGroups';

const finding = (over: Partial<ReadinessFinding>): ReadinessFinding => ({
  id: 'checks-none',
  kind: 'checks',
  level: 'blocks',
  text: "Teamtrail can't verify work yet: no checks",
  why: 'verification.json names no check that runs',
  ...over,
});

describe('firstRunPlace', () => {
  it('opens Approvals for checks committed but not approved here', () => {
    expect(firstRunPlace(finding({ id: 'checks-unapproved' }))).toEqual({
      label: 'Review and approve the checks',
      section: 'approvals',
    });
  });

  it('opens Verification for no checks it can suggest, and for a check that cannot run', () => {
    expect(firstRunPlace(finding({}))?.section).toBe('verification');
    expect(firstRunPlace(finding({ id: 'check:test', kind: 'check' }))?.section).toBe('verification');
  });

  it('leaves a finding with a one-click fix to its fix', () => {
    const fix = { kind: 'add-checks' as const, checks: [{ name: 'test', run: ['npm', 'test'], cwd: '', known: true }] };
    expect(firstRunPlace(finding({ fix, fixHash: 'sha256:x' }))).toBeUndefined();
  });

  it('says nothing for what the person runs themselves', () => {
    expect(firstRunPlace(finding({ id: 'program:go', kind: 'program' }))).toBeUndefined();
    expect(firstRunPlace(finding({ id: 'repo-new' }))).toBeUndefined();
  });

  it('only names sections Settings has', () => {
    const ids = SETTINGS_GROUPS.flatMap((g) => g.sections.map((s) => s.id));
    for (const id of ['checks-unapproved', 'checks-none'])
      expect(ids).toContain(firstRunPlace(finding({ id }))?.section);
  });
});
