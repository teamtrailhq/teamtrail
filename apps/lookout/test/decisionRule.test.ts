import type { AuditDecision } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { decisionRule } from '../src/features/decisions/decisionRule';

const decision = (o: Partial<AuditDecision>) => ({ id: 'D-4', summary: '', answer: '', ...o }) as AuditDecision;

describe('decisionRule', () => {
  it("covers the decision's folder, with the decision in its own words as the reason", () => {
    const d = decision({ summary: 'Prices are\nstored in cents' });
    expect(decisionRule(d, 'src/pricing/')).toEqual({
      when: ['src/pricing/**'],
      why: 'D-4: Prices are stored in cents',
    });
  });

  it('falls back to the answer and keeps the reason short', () => {
    const r = decisionRule(decision({ answer: 'x'.repeat(400) }), 'api/');
    expect(r.why).toHaveLength(200);
    expect(r.why.endsWith('…')).toBe(true);
  });
});
