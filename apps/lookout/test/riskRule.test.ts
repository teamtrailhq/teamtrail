import { describe, expect, it } from 'vitest';
import { riskRule } from '../src/features/discovery/riskRule';

describe('Make it a rule for a risk', () => {
  it('suggests the paths the risk names in backticks, with the risk word for word as the reason', () => {
    const text = 'Regressions: `apps/api/src/jobs/pg-boss.types.ts` and `apps/web/app/settings/` are shared.';
    expect(riskRule(text)).toEqual({
      when: ['apps/api/src/jobs/pg-boss.types.ts', 'apps/web/app/settings/'],
      why: text,
    });
    expect(riskRule('Polish Excel: `;` versus `,`').when).toEqual([]);
  });
});
