import type { Ticket } from '../model/types';

/** A brief's open question taken up by a ticket (questionLinks.ts). */
export interface QuestionLink {
  question: string;
  ticketId: string;
}

/**
 * Where an open question stands: answered (its ticket closed as completed), open (its ticket still is), ruled out
 * (closed as not planned), or not taken up (no ticket names it yet).
 */
export type QuestionState = 'answered' | 'open' | 'ruled-out' | 'not-taken-up';

export interface BriefQuestion {
  /** `Q-<n>`, by its place in the brief. */
  id: string;
  text: string;
  state: QuestionState;
  ticket?: Pick<Ticket, 'id' | 'key' | 'title'>;
}

export const questionId = (i: number) => `Q-${i + 1}`;

function stateOf(tickets: Ticket[]): QuestionState {
  if (!tickets.length) return 'not-taken-up';
  if (tickets.some((t) => t.state === 'open')) return 'open';
  return tickets.some((t) => t.closeReason !== 'not_planned') ? 'answered' : 'ruled-out';
}

/**
 * Each of a brief's open questions with where it stands, from the tickets agents linked to it: deterministic, the
 * open ticket first, else the last one closed. A link to a ticket that no longer exists counts for nothing.
 */
export function briefQuestions(questions: string[], links: QuestionLink[], tickets: Ticket[]): BriefQuestion[] {
  return questions.map((text, i) => {
    const linked = links
      .filter((l) => l.question === text)
      .map((l) => tickets.find((t) => t.id === l.ticketId))
      .filter((t): t is Ticket => !!t);
    const state = stateOf(linked);
    const shown = linked.find((t) => t.state === 'open') ?? linked.at(-1);
    const ticket = shown && { id: shown.id, key: shown.key, title: shown.title };
    return { id: questionId(i), text, state, ...(ticket ? { ticket } : {}) };
  });
}
