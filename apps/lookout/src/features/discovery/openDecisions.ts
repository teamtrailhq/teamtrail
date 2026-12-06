import type { MapSnapshot, Ticket } from '@teamtrail/core';

export type OpenDecision = Pick<Ticket, 'id' | 'key' | 'title'>;

/**
 * The trail's decisions still to make: its open junction tickets, in number order. Accepting the brief or approving
 * the plan before they're answered warns, never blocks (DecisionsOpenAsk.tsx): an answer may change the plan.
 */
export function openDecisions(snap: MapSnapshot | undefined): OpenDecision[] {
  if (!snap) return [];
  return snap.tickets
    .filter((t) => t.type === 'junction' && t.state === 'open')
    .sort((a, b) => Number(a.id) - Number(b.id) || a.id.localeCompare(b.id))
    .map(({ id, key, title }) => ({ id, key, title }));
}
