import type { FlowResult } from '../model/flowResult';

/** What Teamtrail walking a criterion's flow says of it: proven, failed at a step, or nothing (not walked). */
export function flowGrade(
  criterion: string,
  flows: FlowResult[] | undefined,
): { kind: 'verified'; evidence: string } | { kind: 'failed'; why: string } | undefined {
  const r = flows?.find((f) => f.criterion === criterion);
  if (!r) return undefined;
  if (r.status === 'passed') return { kind: 'verified', evidence: 'walked by Teamtrail' };
  const at = r.step ? ` at step ${r.step}` : '';
  return { kind: 'failed', why: `user flow failed${at}${r.error ? `: ${r.error}` : ''}` };
}
