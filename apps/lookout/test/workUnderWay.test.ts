import type { MapSnapshot, Ticket } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { underWayLine } from '../src/features/settings/underWayLine';
import { workUnderWay } from '../src/features/settings/workUnderWay';

const ticket = (id: string, patch: Partial<Ticket> = {}): Ticket => ({
  id,
  key: `#${id}`,
  title: `Ticket ${id}`,
  type: 'task',
  body: '',
  state: 'open',
  blockedBy: [],
  comments: [],
  createdAt: 0,
  updatedAt: 0,
  ...patch,
});

const snap = (id: string, tickets: Ticket[], archived?: true): MapSnapshot =>
  ({ map: { id, key: id, title: id, archived }, tickets }) as unknown as MapSnapshot;

describe('work under way, for the note after a settings change', () => {
  const snaps = [
    snap('a', [
      ticket('1', { assignee: 'claude-01' }),
      ticket('2'),
      ticket('3', { assignee: 'claude-02', status: 'blocked' }),
      ticket('4', { assignee: 'claude-03', state: 'closed' }),
    ]),
    snap('b', [ticket('5', { assignee: 'codex-01', status: 'verifying' })]),
    snap('c', [ticket('6', { assignee: 'claude-04' })], true),
  ];

  it('lists the tickets an agent is on now, every trail but archived ones, or one trail', () => {
    expect(workUnderWay(snaps).map((t) => `${t.mapId}${t.key}`)).toEqual(['a#1', 'b#5']);
    expect(workUnderWay(snaps, 'b').map((t) => t.key)).toEqual(['#5']);
  });

  it('says what the change means for them, one or several', () => {
    expect(underWayLine('finish', 1)).toBe('The change counts for it when it finishes.');
    expect(underWayLine('claim', 2)).toMatch(/^They keep what they started with/);
    expect(underWayLine('told', 2)).toBe('Their agents are told at their next progress report.');
  });
});
