import path from 'node:path';
import { AGENTS_DIR } from '../agents/agentLink';
import { ignoreAgentsDir } from '../agents/ignoreAgentsDir';
import { readJsonFile, writeJsonAtomic } from '../lib/jsonFile';
import type { RiskLink } from './briefRisks';

/*
 * Which acceptance criterion covers each of a brief's risks: the agent names them when it writes criteria
 * (set_criteria's and add_ticket's `covers`). Display only, kept on this machine next to the question links:
 *   <tracker>/.agents/brief-risks/<mapId>.json
 * Keyed by the risk's text, so a resubmitted brief keeps the links of the risks it still names.
 */
interface LinksFile {
  v: 1;
  links: RiskLink[];
}

const safe = (s: string) => s.replace(/[^\w.-]/g, '_');
const file = (root: string, mapId: string) => path.join(root, AGENTS_DIR, 'brief-risks', `${safe(mapId)}.json`);

const valid = (l: unknown): l is RiskLink =>
  !!l &&
  typeof (l as RiskLink).risk === 'string' &&
  typeof (l as RiskLink).ticketId === 'string' &&
  typeof (l as RiskLink).criterion === 'string';

/** The links the agents made on this trail's brief, oldest first. */
export function riskLinks(root: string, mapId: string): RiskLink[] {
  const f = readJsonFile<LinksFile>(file(root, mapId));
  return f?.v === 1 && Array.isArray(f.links) ? f.links.filter(valid) : [];
}

/**
 * Records the criteria of `ticketId` that cover risks, replacing that ticket's earlier links: its criteria were just
 * written again, so what they cover is what this call says.
 */
export function linkRisks(root: string, mapId: string, ticketId: string, covers: Omit<RiskLink, 'ticketId'>[]) {
  const had = riskLinks(root, mapId);
  const kept = had.filter((l) => l.ticketId !== ticketId);
  if (!covers.length && kept.length === had.length) return;
  ignoreAgentsDir(root);
  const links = [...kept, ...covers.map((c) => ({ risk: c.risk, ticketId, criterion: c.criterion }))];
  writeJsonAtomic(file(root, mapId), { v: 1, links } satisfies LinksFile);
}
