import { readCriteria } from '../criteria/criteriaStore';
import type { Ticket } from '../model/types';
import { trustedChecks } from '../verification/checksApproval';
import { type BriefRisk, briefRisks } from './briefRisks';
import { readBrief } from './briefStore';
import { riskAcceptances } from './riskAcceptances';
import { riskLinks } from './riskLinks';

/**
 * Where each risk of a trail's brief stands on this machine (briefRisks.ts): the agents' links, the trail's current
 * criteria, the diff rules of the approved verification.json and the trail lead's acceptances. None without a brief.
 */
export function readBriefRisks(root: string, mapId: string, tickets: Ticket[]): BriefRisk[] {
  const section = readBrief(root, mapId)?.sections.risks ?? '';
  if (!section.trim()) return [];
  return briefRisks({
    section,
    links: riskLinks(root, mapId),
    tickets,
    criteria: readCriteria(root, mapId),
    rules: trustedChecks(root).config.config?.rules ?? [],
    accepted: riskAcceptances(root, mapId),
  });
}
