import type { AuditDecision } from '@teamtrail/core';

const MAX_WHY = 200;

/** The rule a decision suggests: its folder, and the decision in its own words as the reason. */
export function decisionRule(d: AuditDecision, area: string) {
  const said = (d.summary || d.answer).replace(/\s+/g, ' ').trim();
  const why = `${d.id}: ${said}`;
  return { when: [`${area}**`], why: why.length > MAX_WHY ? `${why.slice(0, MAX_WHY - 1)}…` : why };
}
