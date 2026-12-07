import { deriveStates, type Ticket, type TicketType } from '@teamtrail/core';

/** Ticket types whose work changes the code: two agents on them in one checkout would collide. */
const CODE: TicketType[] = ['task', 'execute', 'prototype'];

/**
 * How many tickets on a trail an agent could take now and nobody holds: open, unclaimed, not waiting on another
 * ticket (or back for rework), of a type the discovery gate lets agents claim (`claimable`, undefined for any), never
 * a HITL task, which needs a person. Without a worktree per ticket (`worktrees` false), only work that changes no
 * code counts, since another agent would share the checkout. A count to size the crew by, never a gate: each agent
 * still asks Teamtrail for its next ticket, and gets one only when every gate lets it.
 */
export function readyWork(o: { tickets: Ticket[]; claimable?: TicketType[]; worktrees: boolean }): number {
  const states = deriveStates(o.tickets);
  return o.tickets.filter((t) => {
    const state = states.get(t.id);
    if (state !== 'frontier' && state !== 'rework') return false;
    if (o.claimable && !o.claimable.includes(t.type)) return false;
    if (t.hitl && (t.type === 'task' || t.type === 'execute')) return false;
    return o.worktrees || !CODE.includes(t.type);
  }).length;
}
