import { describe, expect, it } from 'vitest';
import { briefQuestions } from '../src/discovery/briefQuestions';
import type { Ticket } from '../src/model/types';

function ticket(id: string, patch: Partial<Ticket> = {}): Ticket {
  return {
    id,
    key: `#${id}`,
    title: `Ticket ${id}`,
    type: 'junction',
    body: '',
    state: 'open',
    blockedBy: [],
    comments: [],
    createdAt: 0,
    updatedAt: 0,
    ...patch,
  };
}

const Q = ['Which zip library?', 'Who may export?', 'How long are exports kept?', 'Email or download?'];

describe('briefQuestions', () => {
  it('says where each open question stands from the tickets that take it up', () => {
    const tickets = [
      ticket('1', { state: 'closed', closeReason: 'completed' }),
      ticket('2'),
      ticket('3', { state: 'closed', closeReason: 'not_planned' }),
    ];
    const links = [
      { question: Q[0], ticketId: '1' },
      { question: Q[1], ticketId: '2' },
      { question: Q[2], ticketId: '3' },
    ];
    expect(briefQuestions(Q, links, tickets).map((q) => [q.id, q.state, q.ticket?.key])).toEqual([
      ['Q-1', 'answered', '#1'],
      ['Q-2', 'open', '#2'],
      ['Q-3', 'ruled-out', '#3'],
      ['Q-4', 'not-taken-up', undefined],
    ]);
  });

  it('shows the open ticket of several, and counts a link to a removed ticket for nothing', () => {
    const tickets = [ticket('1', { state: 'closed', closeReason: 'completed' }), ticket('2')];
    const links = [
      { question: Q[0], ticketId: '1' },
      { question: Q[0], ticketId: '2' },
      { question: Q[1], ticketId: 'gone' },
    ];
    const [first, second] = briefQuestions(Q.slice(0, 2), links, tickets);
    expect([first.state, first.ticket?.id]).toEqual(['open', '2']);
    expect(second.state).toBe('not-taken-up');
  });
});
