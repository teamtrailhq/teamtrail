import { OperationError, questionId } from '@teamtrail/core';
import { readBrief } from '@teamtrail/core/agents';

/**
 * The brief's open questions a new ticket takes up, by their ids (`Q-1`, …, in the brief's order): their text, so the
 * link outlives a resubmission that keeps them (questionLinks.ts). An id the brief doesn't have is refused before
 * anything is written, with the ones it has.
 */
export function settledQuestions(root: string, mapId: string, ids: string[] | undefined): string[] {
  if (!ids?.length) return [];
  const asked = readBrief(root, mapId)?.sections.openQuestions ?? [];
  const byId = new Map(asked.map((q, i) => [questionId(i), q]));
  const unknown = ids.filter((id) => !byId.has(id));
  if (unknown.length) {
    const has = [...byId.keys()].join(', ') || 'none';
    throw new OperationError(`settles: the brief has no ${unknown.join(', ')} (its open questions: ${has})`);
  }
  return [...new Set(ids)].map((id) => byId.get(id)!);
}
