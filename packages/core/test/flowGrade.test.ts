import { describe, expect, it } from 'vitest';
import { checkCriteria, type Criterion } from '../src/criteria/criteria';
import type { FlowResult } from '../src/model/flowResult';

const flow = [
  { kind: 'goto', path: '/x' },
  { kind: 'expect-text', text: 'ok' },
] as Criterion['flow'];
const criteria: Criterion[] = [
  { id: 'AC-1', kind: 'e2e', text: 'Shows ok', flow },
  { id: 'AC-2', kind: 'e2e', text: 'Shows more', flow },
  { id: 'AC-3', kind: 'unit', text: 'Logic' },
];
const walked = (status: FlowResult['status'], more: Partial<FlowResult> = {}): FlowResult => ({
  criterion: 'AC-1',
  status,
  durationMs: 5,
  ...more,
});

describe('criteria graded by the flows Teamtrail walked', () => {
  it('a walked flow proves its criterion with no evidence from the agent; one not walked is graded as before', () => {
    const r = checkCriteria(
      criteria,
      [
        { id: 'AC-2', evidence: 'test:shows more' },
        { id: 'AC-3', evidence: 'check:test' },
      ],
      [
        {
          name: 'test',
          argv: [],
          cwd: '.',
          exitCode: 0,
          timedOut: false,
          durationMs: 1,
          log: '',
          tail: '',
          truncated: false,
        },
      ],
      { flows: [walked('passed')] },
    );
    expect(r.lines[0]).toBe('AC-1 ✓ walked by Teamtrail · Shows ok');
    expect(r.missing).toEqual([]);
    expect(r.claimed).toEqual(['AC-2']);
    expect(r.unwalked).toEqual(['AC-2']);
  });

  it('a failed flow fails its criterion at its step, whatever the agent claims', () => {
    const r = checkCriteria(criteria.slice(0, 1), [{ id: 'AC-1', evidence: 'test:all good' }], [], {
      flows: [walked('failed', { step: 2, error: "getByText('ok') · element(s) not found" })],
    });
    expect(r.failed).toEqual(['AC-1']);
    expect(r.lines[0]).toBe("AC-1 ✗ user flow failed at step 2: getByText('ok') · element(s) not found · Shows ok");
  });

  it('without flows, a criterion with one is graded on its evidence and marked unwalked', () => {
    const r = checkCriteria(criteria.slice(0, 1), [], []);
    expect(r.missing).toEqual(['AC-1']);
    expect(r.unwalked).toEqual(['AC-1']);
  });
});
