import type { CodeReviewPass } from '../model/codeReview';

/** A reviewer's code review pass in one line, the same on the ticket, in the proof and in the Lookout. */
export function codeReviewLine(c: CodeReviewPass): string {
  if (!c.ran) return `code review not run: ${c.why ?? 'no reason given'}`;
  return c.with ? `code review run with ${c.with}` : 'code review run';
}
