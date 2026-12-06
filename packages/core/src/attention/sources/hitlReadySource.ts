import { AGENT_ASKS_TYPES } from '../../model/types';
import { attention, deriveStates } from '../../planning/derive';
import type { AttentionSource, Candidate } from '../types';
import { clip } from './clip';

/**
 * Ready HITL tasks nobody is working on: work only a person can do or approve. Junctions and prototypes are an
 * agent's to take (AGENT_ASKS_TYPES): it does the homework and asks with its recommendation (a `question` item then).
 * Until one does, the map says the trail waits for an agent; the human can still resolve one from the ticket's menu.
 */
export const hitlReadySource: AttentionSource = {
  kind: 'hitl-ready',
  collect({ snaps, questions }) {
    const asked = new Set(questions.map((q) => q.ticketId).filter(Boolean));
    return snaps.flatMap((snap) => {
      const states = deriveStates(snap.tickets, snap.map.mode);
      return snap.tickets
        .filter(
          (t) =>
            states.get(t.id) === 'frontier' &&
            attention(t) === 'hitl' &&
            !AGENT_ASKS_TYPES.includes(t.type) &&
            !asked.has(t.id),
        )
        .map((t): Candidate => ({
          kind: 'hitl-ready',
          mapId: snap.map.id,
          ticketId: t.id,
          title: clip(`${t.key} ${t.title}`),
          since: t.updatedAt,
          urgency: 'soon',
          ref: t.id,
          holds: [t.id],
          notes: ['needs a person to take it'],
        }));
    });
  },
};
