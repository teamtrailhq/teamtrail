import { describe, expect, it } from 'vitest';
import type { ScorecardTicket } from '../src/model/scorecard';
import type { VerificationAttempt } from '../src/model/verification';
import { agentScorecard } from '../src/scorecard/agentScorecard';
import { criteriaProven } from '../src/scorecard/criteriaProven';
import { scorecardMarkdown } from '../src/scorecard/scorecardMarkdown';

const none = { info: 0, warn: 0, error: 0 };

function ticket(id: string, criteria?: { checked: number; total: number }, verified = true): ScorecardTicket {
  return {
    mapId: 'm',
    ticketId: id,
    type: 'task',
    verified,
    attempts: [{ agent: 'claude-01', sessionId: 's1', result: verified ? 'pass' : 'fail' }],
    findings: none,
    ...(criteria ? { criteria } : {}),
  };
}

const attempt = (criteria: Partial<NonNullable<VerificationAttempt['criteria']>>) =>
  ({ criteria: { lines: [], missing: [], failed: [], manual: [], evidence: [], ...criteria } }) as never;

describe('criteria proved by a check', () => {
  it("counts what a passing check proved, never the agent's word, a sign-off or what's missing", () => {
    const a = attempt({ lines: ['1', '2', '3', '4', '5'], claimed: ['AC-2'], manual: ['AC-3'], missing: ['AC-4'] });
    expect(criteriaProven(a)).toEqual({ checked: 2, total: 5 });
    const signOff = attempt({ lines: ['1', '2', '3'], claimed: ['AC-1'], manual: ['AC-1'] });
    expect(criteriaProven(signOff)).toEqual({ checked: 2, total: 3 });
  });

  it('says nothing for an attempt with no criteria, or from before claims were told apart', () => {
    expect(criteriaProven(attempt({}))).toBeUndefined();
    expect(criteriaProven(attempt({ lines: ['1'] }))).toBeUndefined();
    expect(criteriaProven(undefined)).toBeUndefined();
  });

  it('adds up per group and overall, over verified tickets only, and shows in the Markdown', () => {
    const card = agentScorecard({
      tickets: [
        ticket('1', { checked: 3, total: 4 }),
        ticket('2', { checked: 0, total: 2 }),
        ticket('3', { checked: 5, total: 5 }, false),
        ticket('4'),
      ],
      sessions: [{ id: 's1', model: 'claude-sonnet-5-5' }],
    });
    expect(card.criteria).toEqual({ checked: 3, total: 6, rate: 0.5 });
    expect(card.byModel[0].criteria).toEqual({ checked: 3, total: 6, rate: 0.5 });
    expect(scorecardMarkdown(card)).toContain(
      "50% of verified work's acceptance criteria were proved by a check (3 of 6); the rest were the agent's word.",
    );
  });

  it('leaves the field out when no verified ticket has criteria', () => {
    const card = agentScorecard({ tickets: [ticket('1')], sessions: [] });
    expect(card.criteria).toBeUndefined();
    expect(card.byModel[0].criteria).toBeUndefined();
  });
});
