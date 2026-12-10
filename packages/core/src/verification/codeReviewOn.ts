import { trustedChecks } from './checksApproval';

/** Whether reviewers are asked for a code review pass, from the verification.json approved on this machine. */
export const codeReviewOn = (root: string): boolean => trustedChecks(root).config.config?.codeReview === true;
