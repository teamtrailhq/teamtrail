import type { DiscoveryBrief } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { bannerText } from '../src/features/discovery/bannerText';

const brief = (o: Partial<DiscoveryBrief>): DiscoveryBrief =>
  ({ mapId: 'export', status: 'changes-requested', sections: {}, ...o }) as DiscoveryBrief;

describe('the discovery banner after a change request', () => {
  it('quotes the note and names the agent that revises the brief', () => {
    const t = bannerText({ brief: brief({ note: 'Only Polish strings' }), agent: 'claude-01' });
    expect(t).toEqual({
      lead: 'You asked for changes',
      rest: '“Only Polish strings” claude-01 is told at its next step and revises it.',
      waiting: false,
    });
  });

  it('says nobody is there to revise it, with the start command, when no agent is on the trail', () => {
    const t = bannerText({ brief: brief({ note: 'Only Polish strings' }), start: 'claude "/scout resume export"' });
    expect(t.waiting).toBe(true);
    expect(t.rest).toMatch(/No agent is on the trail to revise it/);
  });

  it('keeps the other states as they were', () => {
    expect(bannerText({ brief: brief({ status: 'submitted' }) }).lead).toBe('Discovery brief ready for your review');
    expect(bannerText({ brief: brief({ status: 'draft' }), start: 'x' }).lead).toBe('Waiting for an agent');
  });
});

describe('the discovery banner while decisions are open', () => {
  it('says to answer them first, then approve the plan', () => {
    const t = bannerText({ brief: brief({ status: 'submitted' }), decisions: 5 });
    expect(t.rest).toBe('Answer the 5 open decisions first, then approve the plan. Building starts once you do.');
    expect(bannerText({ brief: brief({ status: 'submitted' }), decisions: 1 }).rest).toMatch(
      /^Answer the open decision/,
    );
  });
});
