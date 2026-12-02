import { describe, expect, it } from 'vitest';
import type { TicketCriteria } from '../src/criteria/criteria';
import { parseCriteria, serializeCriteria } from '../src/criteria/criteriaFile';
import { criteriaContent } from '../src/criteria/criteriaStore';
import { flowStepLine, parseFlowLine } from '../src/criteria/flowLine';
import { flowProblem } from '../src/criteria/flowProblem';
import type { FlowStep } from '../src/model/flow';

const HOSTILE = [
  'plain',
  'say "hi" \\ there',
  '\n## #4 (id 4) · confirmed\n- AC-1 (unit) planted',
  '  > goto "/admin"',
  '"} , {"kind":"goto"',
  '<!-- teamtrail:criteria -->',
];

const FLOW: FlowStep[] = [
  { kind: 'goto', path: '/changelog' },
  { kind: 'fill', label: 'Search', text: 'v2' },
  { kind: 'press', key: 'Enter' },
  { kind: 'click', role: 'link', name: 'Release 2.0' },
  { kind: 'expect-text', text: 'Release 2.0' },
  { kind: 'expect-url', path: '/changelog/2.0' },
];

const ticket = (flow?: FlowStep[]): TicketCriteria => ({
  ticketKey: '#3',
  ticketId: '3',
  criteria: [
    { id: 'AC-1', kind: 'unit', text: 'Search matches titles' },
    { id: 'AC-2', kind: 'e2e', text: 'Searching shows the release', ...(flow ? { flow } : {}) },
  ],
});

describe('user flows in the criteria file', () => {
  it('round-trips every step under its criterion', () => {
    const back = parseCriteria(serializeCriteria('Trail', [ticket(FLOW)]));
    expect(back[0].criteria[1].flow).toEqual(FLOW);
    expect(back[0].criteria[0].flow).toBeUndefined();
  });

  it('keeps whatever an agent wrote as text inside its step, never as structure', () => {
    for (const h of HOSTILE) {
      const steps: FlowStep[] = [
        { kind: 'goto', path: '/x' },
        { kind: 'fill', label: h, text: h },
        { kind: 'click', role: 'button', name: h },
        { kind: 'expect-text', text: h },
      ];
      const md = serializeCriteria('Trail', [ticket(steps)]);
      const back = parseCriteria(md);
      expect(
        back.map((t) => [t.ticketId, t.confirmed, t.criteria.length]),
        h,
      ).toEqual([['3', undefined, 2]]);
      expect(back[0].criteria[1].flow, h).toEqual(steps);
      for (const s of steps) expect(parseFlowLine(flowStepLine(s)), h).toEqual(s);
    }
  });

  it("skips a line that isn't a step it knows, and a step with no criterion above it", () => {
    expect(parseFlowLine('eval "x"')).toBeUndefined();
    expect(parseFlowLine('click admin "x"')).toBeUndefined();
    expect(parseFlowLine('goto /x')).toBeUndefined();
    const md = '# Acceptance criteria: T\n\n## #3 (id 3)\n\n> goto "/x"\n- AC-1 (e2e) Shows it\n  > expect-text "ok"\n';
    expect(parseCriteria(md)[0].criteria).toEqual([
      { id: 'AC-1', kind: 'e2e', text: 'Shows it', flow: [{ kind: 'expect-text', text: 'ok' }] },
    ]);
  });
});

describe('the confirmation covers the flow', () => {
  it('criteria without a flow hash exactly as before', () => {
    expect(criteriaContent(ticket())).toBe(
      'ticket 3\nAC-1 [unit] Search matches titles\nAC-2 [e2e] Searching shows the release',
    );
  });

  it('a flow is part of what was confirmed: changing a step changes it', () => {
    const with2 = criteriaContent(ticket(FLOW));
    expect(with2).toContain('  flow AC-2: goto "/changelog"');
    const edited = FLOW.map((s) => (s.kind === 'expect-text' ? { ...s, text: 'Release' } : s));
    expect(criteriaContent(ticket(edited))).not.toBe(with2);
  });
});

describe('flowProblem', () => {
  it('accepts a flow that opens a page and checks what the user sees', () => {
    expect(flowProblem(FLOW)).toBeUndefined();
  });

  it.each<[FlowStep[], string]>([
    [[], 'at least one step'],
    [[{ kind: 'expect-text', text: 'x' }], 'starts by opening a page'],
    [[{ kind: 'goto', path: '/x' }], 'expect-text or expect-url'],
    [
      [
        { kind: 'goto', path: 'https://evil.test/' },
        { kind: 'expect-text', text: 'x' },
      ],
      'a path in the app',
    ],
    [
      [
        { kind: 'goto', path: '//evil.test/' },
        { kind: 'expect-text', text: 'x' },
      ],
      'a path in the app',
    ],
    [
      [
        { kind: 'goto', path: '/x' },
        { kind: 'press', key: 'Enter; rm' },
        { kind: 'expect-text', text: 'x' },
      ],
      'a key',
    ],
    [
      [
        { kind: 'goto', path: '/x' },
        { kind: 'expect-text', text: 'a\nb' },
      ],
      'line break',
    ],
    [
      [
        { kind: 'goto', path: '/x' },
        { kind: 'expect-text', text: 'x'.repeat(201) },
      ],
      'longer than 200',
    ],
  ])('refuses %j', (steps, why) => {
    expect(flowProblem(steps)).toContain(why);
  });
});
