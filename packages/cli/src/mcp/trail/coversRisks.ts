import { OperationError, riskId, riskItems, type MapSnapshot, type Ticket } from '@teamtrail/core';
import { readBrief } from '@teamtrail/core/agents';
import { linkRisks, readBriefRisks } from '@teamtrail/core/node';

/**
 * The brief's risks each criterion covers, by their ids (`RK-1`, …, in the order the brief lists them): resolved to
 * the risk's text and the criterion's `AC-<n>` before anything is written, so an id the brief hasn't got refuses the
 * whole call, with the ones it has.
 */
export function coveredRisks(root: string, mapId: string, items: { covers?: string[] }[]) {
  const asked = items.flatMap((c) => c.covers ?? []);
  if (!asked.length) return [];
  const risks = riskItems(readBrief(root, mapId)?.sections.risks ?? '');
  const byId = new Map(risks.map((r, i) => [riskId(i), r]));
  const unknown = [...new Set(asked.filter((id) => !byId.has(id)))];
  if (unknown.length) {
    const has = [...byId.keys()].join(', ') || 'none';
    throw new OperationError(`covers: the brief has no ${unknown.join(', ')} (its risks: ${has})`);
  }
  return items.flatMap((c, i) =>
    [...new Set(c.covers ?? [])].map((id) => ({ risk: byId.get(id)!, criterion: `AC-${i + 1}` })),
  );
}

/**
 * Records what the ticket's criteria cover, before the criteria are written: the Lookout reloads on the criteria
 * file, and a link to a criterion not written yet covers nothing until it is.
 */
export function linkCovers(root: string, mapId: string, t: Ticket, covers: { risk: string; criterion: string }[]) {
  linkRisks(root, mapId, t.id, covers);
}

/**
 * Tells the agent which of the brief's risks nothing covers yet, so the plan the human approves names how each risk
 * is checked. Nothing when the brief lists no risks.
 */
export function afterCriteria(root: string, snap: MapSnapshot) {
  const open = readBriefRisks(root, snap.map.id, snap.tickets).filter((r) => r.state === 'not-covered');
  if (!open.length) return {};
  return {
    risksNotCovered: open.map((r) => `${r.id}: ${r.text}`),
    risksNote:
      "The brief's risks no criterion covers yet. Where one is about this ticket, add a criterion for it and name it in covers; the human sees each risk as covered or not when approving the plan.",
  };
}
