import type { MapSnapshot, Ticket } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { openDecisions } from '../src/features/discovery/openDecisions';

const ticket = (id: string, type: Ticket['type'], state: Ticket['state'] = 'open'): Ticket =>
  ({ id, key: `#${id}`, title: `T${id}`, type, state, body: '', blockedBy: [], comments: [], createdAt: 0 }) as Ticket;

const snap = (tickets: Ticket[]) => ({ tickets }) as unknown as MapSnapshot;

describe('the decisions still open on a trail', () => {
  it('are its open junction tickets, in number order', () => {
    const s = snap([
      ticket('14', 'junction'),
      ticket('15', 'execute'),
      ticket('9', 'junction'),
      ticket('13', 'junction', 'closed'),
    ]);
    expect(openDecisions(s).map((d) => d.key)).toEqual(['#9', '#14']);
  });

  it('are none without a trail or a junction', () => {
    expect(openDecisions(undefined)).toEqual([]);
    expect(openDecisions(snap([ticket('2', 'research')]))).toEqual([]);
  });
});
