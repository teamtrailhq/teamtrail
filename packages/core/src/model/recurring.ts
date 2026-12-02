/**
 * Review feedback that keeps coming back: work sent back in review (a FAIL verdict, an agent's or the trail lead's)
 * on several tickets in the same folder, which no approved diff rule covers yet. What a reviewer says three times is
 * worth saying in code: a check, or a rule that asks. Derived on read from the evidence (scorecard/findRecurring.ts);
 * nothing is stored.
 */
export interface RecurringFeedback {
  /** The folder as a glob (`src/auth/**`), or a top-level file. */
  area: string;
  /** The tickets sent back there, oldest first, each once. */
  tickets: { mapId: string; ticketId: string; ticketKey: string }[];
  /** The newest FAIL verdict there: a new one raises the item again after it was set aside. */
  latest: { id: string; at: number };
  /** The reviewers' first findings there, one line each, newest first, at most three. */
  findings: string[];
}
