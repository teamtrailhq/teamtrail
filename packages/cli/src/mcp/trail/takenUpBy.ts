import { OperationError, questionId, type MapSnapshot } from '@teamtrail/core';
import type { AgentContext } from './agentContext';

export interface TakenUp {
  question: string;
  ticket: string;
}

/**
 * submit_brief's `takenUpBy`: which ticket already on the trail (a junction charted with start_trail) takes up each
 * of the brief's open questions, by its id in this call's `openQuestions` (`Q-1`, …). Resolved to the question's text
 * and the ticket's id before the brief is written, so an unknown question or ticket refuses the whole call.
 */
export function takenUpBy(
  ctx: AgentContext,
  snap: MapSnapshot,
  input: { openQuestions: string[]; takenUpBy?: TakenUp[] },
): { text: string; ticketId: string }[] {
  if (!input.takenUpBy?.length) return [];
  const byId = new Map(input.openQuestions.map((q, i) => [questionId(i), q]));
  return input.takenUpBy.map((l) => {
    const text = byId.get(l.question);
    if (!text) {
      const has = [...byId.keys()].join(', ') || 'none';
      throw new OperationError(`takenUpBy: this brief has no ${l.question} (its open questions: ${has})`);
    }
    return { text, ticketId: ctx.findTicket(snap, l.ticket).id };
  });
}
