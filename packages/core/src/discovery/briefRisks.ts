import type { TicketCriteria } from '../criteria/criteria';
import type { DiffRule } from '../model/diffRule';
import type { Ticket } from '../model/types';

/** A brief's risk covered by an acceptance criterion an agent named with it (riskLinks.ts). */
export interface RiskLink {
  risk: string;
  ticketId: string;
  /** `AC-<n>` of that ticket. */
  criterion: string;
}

/** The trail lead's acceptance of a risk nothing covers, kept on this machine (riskAcceptances.ts). */
export interface RiskAcceptance {
  risk: string;
  reason: string;
  at: number;
}

/**
 * Where a risk stands: covered (a criterion of a ticket in scope names it, or an approved diff rule's `why` is its
 * text), accepted by the trail lead without cover, or not covered yet.
 */
export type RiskState = 'covered' | 'accepted' | 'not-covered';

export interface BriefRisk {
  /** `RK-<n>`, by its place in the brief's risks (diff rules have the `R-<n>` ids). */
  id: string;
  text: string;
  state: RiskState;
  /** What covers it: criteria, by ticket, and the diff rules. */
  criteria: { ticketId: string; key: string; title: string; criterion: string }[];
  rules: string[];
  accepted?: Pick<RiskAcceptance, 'reason' | 'at'>;
}

export const riskId = (i: number) => `RK-${i + 1}`;

/**
 * The risks of a brief's "Risks and possible regressions" section: its top-level list items, a line that continues
 * one joined to it. Text with no list is one risk, so nothing written there goes unseen.
 */
export function riskItems(section: string): string[] {
  const items: string[] = [];
  for (const line of section.split('\n')) {
    const item = /^[-*+]\s+(.*)$/.exec(line) ?? /^\d+[.)]\s+(.*)$/.exec(line);
    if (item) items.push(item[1].trim());
    else if (line.trim() && items.length) items[items.length - 1] += ` ${line.trim()}`;
  }
  if (!items.length && section.trim()) return [section.trim()];
  return items.filter(Boolean);
}

function stateOf(r: Pick<BriefRisk, 'criteria' | 'rules'>, accepted?: RiskAcceptance): RiskState {
  if (r.criteria.length || r.rules.length) return 'covered';
  return accepted ? 'accepted' : 'not-covered';
}

/**
 * Each risk of a brief with where it stands: deterministic, from the links agents made between criteria and risks,
 * the tickets and their current criteria, the approved diff rules and the trail lead's acceptances. A link to a ticket
 * gone or ruled out, or to a criterion it no longer has, covers nothing.
 */
export function briefRisks(i: {
  section: string;
  links: RiskLink[];
  tickets: Ticket[];
  criteria: TicketCriteria[];
  rules: Pick<DiffRule, 'id' | 'why'>[];
  accepted: RiskAcceptance[];
}): BriefRisk[] {
  return riskItems(i.section).map((text, n) => {
    const criteria = i.links
      .filter((l) => l.risk === text)
      .flatMap((l) => {
        const t = i.tickets.find((x) => x.id === l.ticketId && x.closeReason !== 'not_planned');
        const has = i.criteria.find((c) => c.ticketId === l.ticketId)?.criteria.some((c) => c.id === l.criterion);
        return t && has ? [{ ticketId: t.id, key: t.key, title: t.title, criterion: l.criterion }] : [];
      });
    const rules = i.rules.filter((r) => r.why.trim() === text).map((r) => r.id);
    const acceptance = i.accepted.find((a) => a.risk === text);
    const accepted = acceptance && { reason: acceptance.reason, at: acceptance.at };
    const state = stateOf({ criteria, rules }, acceptance);
    return { id: riskId(n), text, state, criteria, rules, ...(accepted ? { accepted } : {}) };
  });
}
