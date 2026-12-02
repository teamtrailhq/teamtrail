import { describe, expect, it } from 'vitest';
import { recurringSource } from '../src/attention/sources/recurringSource';
import type { DiffRule } from '../src/model/diffRule';
import type { VerificationAttempt, VerificationVerdict } from '../src/model/verification';
import { findRecurring, type RecurringTicket } from '../src/scorecard/findRecurring';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 2);

function attempt(id: string, files: string[]): VerificationAttempt {
  return { id, declaredPaths: files } as VerificationAttempt;
}

function verdict(o: {
  id: string;
  attemptId: string;
  at: number;
  text?: string;
  path?: string;
  kind?: 'FAIL' | 'PASS';
}) {
  return {
    id: o.id,
    attemptId: o.attemptId,
    at: o.at,
    verdict: o.kind ?? 'FAIL',
    summary: 'sent back',
    findings: o.text ? [{ severity: 'error', text: o.text, ...(o.path ? { path: o.path } : {}) }] : [],
  } as VerificationVerdict;
}

function ticket(n: number, files: string[], v: Partial<Parameters<typeof verdict>[0]> = {}): RecurringTicket {
  return {
    mapId: 'm',
    ticketId: String(n),
    ticketKey: `#${n}`,
    attempts: [attempt(`A-${n}`, files)],
    verdicts: [verdict({ id: `V-${n}`, attemptId: `A-${n}`, at: now - n * DAY, text: `no backoff ${n}`, ...v })],
  };
}

describe('review feedback that keeps coming back', () => {
  it('three tickets sent back in one folder make a pattern, newest findings first', () => {
    const tickets = [1, 2, 3].map((n) => ticket(n, ['src/sync/queue.ts']));
    const [r, ...rest] = findRecurring({ tickets, rules: [], now });
    expect(rest).toEqual([]);
    expect(r).toMatchObject({
      area: 'src/sync/**',
      tickets: [{ ticketKey: '#3' }, { ticketKey: '#2' }, { ticketKey: '#1' }],
      latest: { id: 'V-1' },
      findings: ['no backoff 1', 'no backoff 2', 'no backoff 3'],
    });
  });

  it("two tickets aren't a pattern, passes don't count, and old verdicts drop out", () => {
    expect(findRecurring({ tickets: [1, 2].map((n) => ticket(n, ['src/a.ts'])), rules: [], now })).toEqual([]);
    const passes = [1, 2, 3].map((n) => ticket(n, ['src/a.ts'], { kind: 'PASS' }));
    expect(findRecurring({ tickets: passes, rules: [], now })).toEqual([]);
    const old = [1, 2, 3].map((n) => ticket(n, ['src/a.ts'], { at: now - 40 * DAY }));
    expect(findRecurring({ tickets: old, rules: [], now })).toEqual([]);
  });

  it("a finding's own path wins over what the attempt changed", () => {
    const tickets = [1, 2, 3].map((n) =>
      ticket(n, [`pkg${n}/x.ts`], { path: 'src/auth/login.ts', text: 'token logged' }),
    );
    expect(findRecurring({ tickets, rules: [], now }).map((r) => r.area)).toEqual(['src/auth/**']);
  });

  it('nothing where an approved rule already covers it', () => {
    const tickets = [1, 2, 3].map((n) => ticket(n, ['src/sync/queue.ts']));
    const rules = [{ id: 'sync', when: ['src/sync/**'], ask: 'Backoff?', why: 'x' }] as DiffRule[];
    expect(findRecurring({ tickets, rules, now })).toEqual([]);
  });

  it('becomes an item that prefills a rule, raised again by the next FAIL', () => {
    const recurring = findRecurring({ tickets: [1, 2, 3].map((n) => ticket(n, ['src/sync/q.ts'])), rules: [], now });
    const [c] = recurringSource.collect({ recurring } as never);
    expect(c).toMatchObject({
      kind: 'recurring',
      title: 'Review sent back 3 tickets in src/sync/**: add a rule?',
      ref: 'src/sync/**:V-1',
      rule: { when: ['src/sync/**'], why: 'Review sent back #3, #2, #1 here: no backoff 1' },
    });
  });
});
