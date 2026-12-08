import { DISCOVERY_TYPES } from '../../discovery/brief';
import type { AttentionSource, Candidate } from '../types';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * Submitted discovery briefs: implementation in the trail waits until the trail lead accepts one. While the trail's
 * junction tickets are open, the brief says to answer them first and steps back behind them (it holds nothing then,
 * so their questions rank first): an answer may change the plan. It never waits for them: accepting stays one click
 * away.
 */
export const briefSource: AttentionSource = {
  kind: 'brief',
  collect({ briefs, snaps }) {
    const byMap = new Map(snaps.map((s) => [s.map.id, s]));
    return briefs.flatMap((b): Candidate[] => {
      const snap = byMap.get(b.mapId);
      if (b.status !== 'submitted' || !snap) return [];
      const open = snap.tickets.filter((t) => t.state === 'open');
      const gated = open.filter((t) => !DISCOVERY_TYPES.includes(t.type));
      const decisions = open.filter((t) => t.type === 'junction').length;
      const first = decisions > 0;
      return [
        {
          kind: 'brief',
          mapId: b.mapId,
          ticketId: b.ticketId,
          title: first
            ? `Answer ${plural(decisions, 'open decision')}, then approve the plan for ${snap.map.title}`
            : `Review the discovery brief for ${snap.map.title}`,
          since: b.submittedAt ?? 0,
          urgency: 'soon',
          ref: b.ticketId ?? b.mapId,
          agent: b.author,
          holds: first ? [] : gated.map((t) => t.id),
          notes: [
            first
              ? 'answer the open decisions first: they may change the plan'
              : 'implementation waits for your review',
          ],
        },
      ];
    });
  },
};
