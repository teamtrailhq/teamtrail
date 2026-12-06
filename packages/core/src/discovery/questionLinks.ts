import path from 'node:path';
import { AGENTS_DIR } from '../agents/agentLink';
import { ignoreAgentsDir } from '../agents/ignoreAgentsDir';
import { readJsonFile, writeJsonAtomic } from '../lib/jsonFile';
import type { QuestionLink } from './briefQuestions';

/*
 * Which ticket takes up each of a brief's open questions: the agent names them when it charts the ticket
 * (add_ticket's `settles`). Display only, kept on this machine next to the charted record:
 *   <tracker>/.agents/brief-questions/<mapId>.json
 * Keyed by the question's text, so a resubmitted brief keeps the links of the questions it still asks.
 */
interface LinksFile {
  v: 1;
  links: QuestionLink[];
}

const safe = (s: string) => s.replace(/[^\w.-]/g, '_');
const file = (root: string, mapId: string) => path.join(root, AGENTS_DIR, 'brief-questions', `${safe(mapId)}.json`);

const valid = (l: unknown): l is QuestionLink =>
  !!l && typeof (l as QuestionLink).question === 'string' && typeof (l as QuestionLink).ticketId === 'string';

/** The links the agents made on this trail's brief, oldest first. */
export function questionLinks(root: string, mapId: string): QuestionLink[] {
  const f = readJsonFile<LinksFile>(file(root, mapId));
  return f?.v === 1 && Array.isArray(f.links) ? f.links.filter(valid) : [];
}

/** Records that `ticketId` takes up these questions of the brief (their text as the brief asks them). */
export function linkQuestions(root: string, mapId: string, questions: string[], ticketId: string) {
  ignoreAgentsDir(root);
  const had = questionLinks(root, mapId);
  const added = questions
    .filter((q) => !had.some((l) => l.question === q && l.ticketId === ticketId))
    .map((question) => ({ question, ticketId }));
  if (added.length) writeJsonAtomic(file(root, mapId), { v: 1, links: [...had, ...added] } satisfies LinksFile);
}
