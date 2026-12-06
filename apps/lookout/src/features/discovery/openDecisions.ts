import type { BriefQuestion, MapSnapshot, Ticket } from '@teamtrail/core';

/** A decision still to make: an open junction ticket, or a brief question no ticket takes up (`id` empty). */
export type OpenDecision = Pick<Ticket, 'id' | 'key' | 'title'>;

/**
 * The trail's decisions still to make: its open junction tickets in number order, then the brief's open questions no
 * ticket takes up. Accepting the brief or approving the plan before they're settled warns, never blocks
 * (DecisionsOpenAsk.tsx): an answer may change the plan.
 */
export function openDecisions(snap: MapSnapshot | undefined, questions: BriefQuestion[] = []): OpenDecision[] {
  const junctions = (snap?.tickets ?? [])
    .filter((t) => t.type === 'junction' && t.state === 'open')
    .sort((a, b) => Number(a.id) - Number(b.id) || a.id.localeCompare(b.id))
    .map(({ id, key, title }) => ({ id, key, title }));
  const untaken = questions
    .filter((q) => q.state === 'not-taken-up')
    .map((q) => ({ id: '', key: q.id, title: q.text }));
  return [...junctions, ...untaken];
}
