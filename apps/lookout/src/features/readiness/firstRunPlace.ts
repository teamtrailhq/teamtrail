import type { ReadinessFinding } from '@teamtrail/core';

/** Where a first-run finding is handled when it has no one-click fix: a button's words and the Settings section. */
export interface FirstRunPlace {
  label: string;
  section: string;
}

/**
 * The place that settles a blocking finding the first-run step can't fix in place, so it is one click away rather
 * than a Settings path to look for: checks committed but not approved here open Approvals; checks that can't run, or
 * none Teamtrail can suggest, open Verification. Others (an install, a program, a new repo) say what to run instead.
 */
export function firstRunPlace(f: ReadinessFinding): FirstRunPlace | undefined {
  if (f.fix) return undefined;
  if (f.id === 'checks-unapproved') return { label: 'Review and approve the checks', section: 'approvals' };
  if (f.id === 'checks-none' || f.id.startsWith('check:')) return { label: 'Set the checks', section: 'verification' };
  return undefined;
}
