import { type CodeReviewPass, type Ticket, vendorOf } from '@teamtrail/core';
import { readAttempts } from '@teamtrail/core/agents';
import { codeReviewOn, reviewRange } from '@teamtrail/core/node';
import type { AgentContext } from './agentContext';

/** How this agent's own tool reviews `what`. Teamtrail only says so: the agent runs it, and nothing else does. */
function howTo(vendor: string, what: string): string {
  const own = `go through ${what} yourself, file by file, looking only for bugs`;
  if (vendor === 'claude')
    return `Run your code-review skill (Skill tool) on ${what}, at medium effort; high when it touches security, data or concurrency, never above. Report only: no --fix, no --comment. If you don't have the skill: ${own}`;
  if (vendor === 'codex')
    return `Run: codex review "Review ${what} for bugs. Report only, change nothing." If that can't run in your sandbox: ${own}`;
  return `Use your own tool's code review if it has one. If not: ${own}`;
}

/**
 * On a claimed review while the project asks for a code review pass: `codeReview`, how to run it and what to do with
 * what it finds. On top of the ticket's guides, whichever those are, and never in place of the verdict.
 */
export function codeReviewNote(ctx: AgentContext, o: { mapId: string; ticket: Ticket; agent: string }) {
  if (o.ticket.type !== 'review' || !o.ticket.reviewOf || !codeReviewOn(ctx.root)) return {};
  const range = reviewRange(readAttempts(ctx.root, o.mapId, o.ticket.reviewOf).at(-1));
  const what = range ? `the changes in git diff ${range}` : 'the change this review ticket names';
  return {
    codeReview: [
      `The human wants a code review of this work before your verdict, on top of any guides you were given. ${howTo(vendorOf(o.agent), what)}.`,
      'Confirm each thing it reports in the code before you use it. Only an unmet criterion or a confirmed bug that matters is a FAIL; mention the rest in your summary.',
      'Then say so in submit_review: codeReview { ran: true, with: what ran it }. For docs or a trivial change, or when it cannot run, skip it: { ran: false, why }.',
    ].join(' '),
  };
}

/** The pass as the verdict keeps it: what the reviewer said, or that it said nothing although it was asked. */
export function codeReviewOf(ctx: AgentContext, given?: CodeReviewPass): { codeReview?: CodeReviewPass } {
  if (given) return { codeReview: given };
  return codeReviewOn(ctx.root) ? { codeReview: { ran: false, why: "the reviewer didn't say" } } : {};
}
