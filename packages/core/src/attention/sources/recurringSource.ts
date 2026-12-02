import type { AttentionSource, Candidate } from '../types';

/**
 * Review feedback that keeps coming back (scorecard/findRecurring.ts): reviews sent work back on several tickets in
 * one folder. The item asks whether a diff rule there (a check, or a question the agent answers) should say it first;
 * it opens the Rules editor prefilled. Set aside, it comes back with the next FAIL there.
 */
export const recurringSource: AttentionSource = {
  kind: 'recurring',
  collect({ recurring = [] }) {
    return recurring.map((r): Candidate => {
      const keys = r.tickets.map((t) => t.ticketKey);
      const first = r.tickets[0];
      return {
        kind: 'recurring',
        mapId: first.mapId,
        ticketId: r.tickets[r.tickets.length - 1].ticketId,
        title: `Review sent back ${keys.length} tickets in ${r.area}: add a rule?`,
        since: r.latest.at,
        urgency: 'soon',
        ref: `${r.area}:${r.latest.id}`,
        holds: [],
        notes: [`sent back: ${keys.join(', ')}`, ...r.findings.map((f) => `“${f}”`)],
        rule: {
          when: [r.area],
          why: `Review sent back ${keys.join(', ')} here: ${r.findings[0] ?? 'see the reviews'}`,
        },
      };
    });
  },
};
