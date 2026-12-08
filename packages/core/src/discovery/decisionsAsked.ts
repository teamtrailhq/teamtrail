import type { MapSnapshot, PendingQuestion, Ticket } from '../model/types';

/**
 * The trail's open junction tickets with an agent's question waiting on them: decisions the human can answer now.
 * An open junction nobody asked about yet (unclaimed, or blocked) is not one: there is nothing to answer. The brief's
 * queue item and the discovery banner both count these, so they say the same.
 */
export function decisionsAsked(snap: MapSnapshot, questions: PendingQuestion[]): Ticket[] {
  const asked = new Set(questions.filter((q) => q.mapId === snap.map.id && q.ticketId).map((q) => q.ticketId));
  return snap.tickets.filter((t) => t.type === 'junction' && t.state === 'open' && asked.has(t.id));
}
