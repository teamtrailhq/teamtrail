/**
 * The code review pass a reviewer reports with its verdict, when the project asks for one (`codeReview` in
 * verification.json): its own tool's review of the change, on top of the ticket's guides. The reviewer's word:
 * Teamtrail never ran it and no gate reads it.
 */
export interface CodeReviewPass {
  ran: boolean;
  /** What did it, as the reviewer names it: "code-review skill, medium", "codex review". */
  with?: string;
  /** Why it didn't run. */
  why?: string;
}
