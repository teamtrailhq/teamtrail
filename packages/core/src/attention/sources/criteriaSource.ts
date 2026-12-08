import type { CriteriaWaiting } from '../../criteria/criteriaHeld';
import type { AttentionSource, Candidate } from '../types';
import { clip } from './clip';

/** Why the criteria wait, in the item's words. */
function note(w: CriteriaWaiting): string {
  if (w.stage === 'after-pass') return `${w.attemptId} passed against them: confirming checks it again by itself`;
  const n = w.count === 1 ? '1 criterion' : `${w.count} criteria`;
  return `${n}: no agent starts it until you confirm them`;
}

/**
 * Tickets whose criteria wait for the trail lead (criteria/criteriaHeld.ts): before any agent may start one, or a
 * pass that waits for them instead of closing. While the trail's brief waits for review, criteria before work are
 * left to it: Approve the plan confirms them all in one step, so they aren't asked one ticket at a time too. Only
 * where the brief's item shows (its trail is read, as briefSource.ts needs), so a held ticket is never left unasked.
 */
export const criteriaSource: AttentionSource = {
  kind: 'criteria',
  collect({ criteria, briefs, snaps }) {
    const read = new Set(snaps.map((s) => s.map.id));
    const inPlan = new Set(briefs.filter((b) => b.status === 'submitted' && read.has(b.mapId)).map((b) => b.mapId));
    const asked = (criteria ?? []).filter((w) => w.stage === 'after-pass' || !inPlan.has(w.mapId));
    return asked.map((w): Candidate => ({
      kind: 'criteria',
      mapId: w.mapId,
      ticketId: w.ticket.id,
      title: clip(`Confirm the criteria of ${w.ticket.key} ${w.ticket.title}`),
      since: w.since,
      urgency: 'soon',
      ref: w.ticket.id,
      holds: [w.ticket.id],
      notes: [note(w)],
    }));
  },
};
