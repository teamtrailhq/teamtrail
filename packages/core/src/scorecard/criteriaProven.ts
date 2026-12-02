import type { VerificationAttempt } from '../model/verification';

/** How many of an attempt's criteria a check proved, of how many: what was verified, not taken on the agent's word. */
export interface CriteriaProven {
  checked: number;
  total: number;
}

/**
 * The attempt's criteria proved by a check that passed: every criterion, less those missing, failed, for the trail
 * lead to sign off, or claimed (the agent's word: a named test, a command, free text). Undefined for an attempt with
 * no criteria, or from before claims were told apart, so older records don't read as all checked.
 */
export function criteriaProven(a: VerificationAttempt | undefined): CriteriaProven | undefined {
  const c = a?.criteria;
  if (!c?.lines.length || c.claimed === undefined) return undefined;
  const total = c.lines.length;
  // a claim that also needs sign-off is listed as both: count each criterion once
  const unproved = new Set([...c.missing, ...c.failed, ...c.manual, ...c.claimed]);
  const checked = total - unproved.size;
  return { checked: Math.max(0, checked), total };
}

/** The checked share over several tickets: checked criteria over all their criteria. Undefined with none. */
export function sumProven(list: (CriteriaProven | undefined)[]): (CriteriaProven & { rate: number }) | undefined {
  const known = list.filter((c): c is CriteriaProven => !!c);
  const total = known.reduce((n, c) => n + c.total, 0);
  if (!total) return undefined;
  const checked = known.reduce((n, c) => n + c.checked, 0);
  return { checked, total, rate: Math.round((checked / total) * 1000) / 1000 };
}
