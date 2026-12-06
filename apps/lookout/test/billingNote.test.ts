import { describe, expect, it } from 'vitest';
import { billingNote, runBilling } from '../src/lib/billingNote';

describe('whether spend is a bill', () => {
  it('reads as on your plan when the agents run here said they are signed in with a Claude plan', () => {
    expect(billingNote([{ billing: 'plan' }, {}])).toMatchObject({ kind: 'plan', tag: 'on your plan' });
  });

  it('reads as an API key when any of them runs on one', () => {
    expect(billingNote([{ billing: 'plan' }, { billing: 'api' }])).toMatchObject({ kind: 'api', tag: 'API key' });
  });

  it('reads as an estimate when no agent here said, as for agents started by hand', () => {
    expect(billingNote([]).tag).toBe('estimate');
    expect(runBilling({})).toBeUndefined();
  });
});
