import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAP_MODE,
  buildAttention,
  type AttentionInput,
  type DiscoveryBrief,
  type MapSnapshot,
  type Ticket,
} from '../src';
import type { CriteriaWaiting } from '../src/criteria/criteriaHeld';

const now = Date.UTC(2026, 11, 8, 12);

const ticket = (id: string, type: Ticket['type']): Ticket => ({
  id,
  key: `#${id}`,
  title: `Ticket ${id}`,
  type,
  body: '',
  state: 'open',
  blockedBy: [],
  comments: [],
  createdAt: now,
  updatedAt: now,
});

const snap = (tickets: Ticket[]): MapSnapshot => ({
  map: {
    id: 'export',
    key: '#1',
    title: 'Data export',
    mode: DEFAULT_MAP_MODE,
    sections: {} as MapSnapshot['map']['sections'],
    createdAt: now,
    updatedAt: now,
  },
  tickets,
});

const brief = (status: DiscoveryBrief['status']) =>
  ({ mapId: 'export', status, ticketId: '2', author: 'claude-01', submittedAt: now, sections: {} }) as DiscoveryBrief;

const waiting = (id: string, stage: CriteriaWaiting['stage']): CriteriaWaiting =>
  ({
    mapId: 'export',
    ticket: { id, key: `#${id}`, title: `Ticket ${id}`, updatedAt: now },
    stage,
    count: 2,
    since: now,
  }) as CriteriaWaiting;

const input = (patch: Partial<AttentionInput>): AttentionInput => ({
  snaps: [],
  questions: [],
  sessions: [],
  approvals: [],
  syncs: [],
  leases: [],
  knowledge: [],
  briefs: [],
  now,
  ...patch,
});

describe('the plan waiting for review', () => {
  const tickets = [ticket('2', 'research'), ticket('3', 'junction'), ticket('4', 'junction'), ticket('8', 'execute')];

  it('leaves criteria before work to Approve the plan, never a pass waiting on them', () => {
    const criteria = [waiting('8', 'before-work'), waiting('9', 'after-pass')];
    const q = buildAttention(input({ snaps: [snap(tickets)], briefs: [brief('submitted')], criteria }));
    expect(q.items.filter((i) => i.kind === 'criteria').map((i) => i.ticketId)).toEqual(['9']);
  });

  it('asks criteria ticket by ticket once the brief is accepted', () => {
    const criteria = [waiting('8', 'before-work')];
    const q = buildAttention(input({ snaps: [snap(tickets)], briefs: [brief('accepted')], criteria }));
    expect(q.items.filter((i) => i.kind === 'criteria').map((i) => i.ticketId)).toEqual(['8']);
  });

  it('still asks criteria ticket by ticket when the trail of a submitted brief wasn’t read', () => {
    const criteria = [waiting('8', 'before-work')];
    const q = buildAttention(input({ snaps: [], briefs: [brief('submitted')], criteria }));
    expect(q.items.filter((i) => i.kind === 'criteria').map((i) => i.ticketId)).toEqual(['8']);
  });

  it('says to answer the decision an agent asked first and ranks its question above it', () => {
    const questions = [
      { id: 'q1', sessionId: 's1', mapId: 'export', ticketId: '3', agent: 'claude-02', text: 'Who?', at: now },
    ];
    const q = buildAttention(input({ snaps: [snap(tickets)], briefs: [brief('submitted')], questions }));
    const b = q.items.find((i) => i.kind === 'brief')!;
    expect(b.title).toBe('Answer 1 open decision, then approve the plan for Data export');
    expect(b.reasons).toEqual(['answer the open decisions first: they may change the plan']);
    expect(q.items[0].kind).toBe('question');
  });

  it('asks for the review while open junctions have no question to answer', () => {
    const b = buildAttention(input({ snaps: [snap(tickets)], briefs: [brief('submitted')] })).items[0];
    expect(b.title).toBe('Review the discovery brief for Data export');
    expect(b.reasons[0]).toBe('implementation waits for your review');
  });

  it('asks for the review once every decision is made', () => {
    const decided = tickets.map((t) => (t.type === 'junction' ? { ...t, state: 'closed' as const } : t));
    const b = buildAttention(input({ snaps: [snap(decided)], briefs: [brief('submitted')] })).items[0];
    expect(b.title).toBe('Review the discovery brief for Data export');
    expect(b.reasons).toEqual(['implementation waits for your review', 'blocks 1 ticket']);
  });
});
