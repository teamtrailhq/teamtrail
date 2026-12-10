import { staleAction } from '../evidence/stale';
import type { CodeReviewPass } from '../model/codeReview';
import type { TicketPhase } from '../model/lifecycle';
import type { MapSnapshot, Ticket } from '../model/types';
import type { VerdictKind, VerificationAttempt, VerificationVerdict } from '../model/verification';
import { ticketPhase } from '../planning/lifecycle/phase';
import { withdrawReviews } from '../planning/lifecycle/reviewTicket';
import { transition } from '../planning/lifecycle/transition';
import { OperationError } from '../planning/operations/operationError';
import { resolve } from '../planning/operations/resolve';
import { codeReviewLine } from './codeReviewLine';
import { DEFAULT_CONFIG } from './config';
import { readAttempts, writeVerdict } from './evidenceStore';
import { holdForOtherModel } from './holdForOtherModel';
import { waitsForHuman } from './outcome';
import { submissionOf } from './resubmit';
import { reviewConflict, type Reviewer } from './reviewIndependence';
import { reviewModelGate, type ReviewModels } from './reviewModelGate';
import { sameModelLine } from './sameModelLine';
import { CHECK_RUNNER, levelFor, verify, type VerifyEnv } from './verifyCompletion';

export interface ReviewSubmission extends Reviewer {
  mapId: string;
  /** The review ticket the reviewer claimed. */
  reviewId: string;
  sessionId?: string;
  /** The model the reviewer runs on, from its own logs: compared with the author's (reviewModelGate.ts). */
  model?: string;
  verdict: VerdictKind;
  summary: string;
  findings?: VerificationVerdict['findings'];
  /** The review ticket's guides and the reviewer's checklist answers, kept on the verdict. They change nothing else. */
  guides?: VerificationVerdict['guides'];
  /** The code review pass the reviewer says it ran. Kept on the verdict; it changes nothing else. */
  codeReview?: CodeReviewPass;
}

export interface ReviewResult {
  verdict: VerificationVerdict;
  /** Where the reviewed ticket went; `verifying` waits for the trail lead, or for checks run again on changed code. */
  phase: TicketPhase;
  /** Set when a PASS on code that changed since its checks ran started a new attempt. */
  attemptId?: string;
  /**
   * The reviewer ran the author's model and the `independent-review` gate enforces: the PASS doesn't count, and
   * `review` is the new review ticket that waits for an agent on another model than `model`.
   */
  held?: { model: string; review?: string };
}

const findingLine = (f: VerificationVerdict['findings'][number]) =>
  `- ${f.severity}${f.path ? ` · \`${f.path}${f.line ? `:${f.line}` : ''}\`` : ''}: ${f.text}`;

/**
 * An agent's verdict on the work behind a review ticket. The verdict is kept
 * next to the attempt, the review ticket closes, and the reviewed ticket moves:
 * FAIL to rework, NEEDS_HUMAN to the trail lead, PASS to done (or to the
 * trail lead's approval at `checks+review+human`). A PASS on code that changed
 * since its checks passed runs them again instead, when `stale` is `reverify`.
 */
export async function submitReview(env: VerifyEnv, r: ReviewSubmission): Promise<ReviewResult> {
  const snap = await env.adapter.loadMap(r.mapId);
  const { review, t } = await reviewedTicket(env, snap, r);
  const conflict = reviewConflict(env.root, r.mapId, t, r);
  if (conflict) throw new OperationError(conflict);
  const last = readAttempts(env.root, r.mapId, t.id).at(-1);
  if (last?.result !== 'pass') throw new OperationError(`${t.key} has no passing attempt to review`);
  const summary = r.summary.trim();
  if (!summary) throw new OperationError('a review needs a summary');
  const models = reviewModelGate({
    root: env.root,
    mapId: r.mapId,
    ticket: t,
    attempt: last,
    reviewer: { agent: r.agent, model: r.model },
    verdict: r.verdict,
  });
  const verdict = await recordVerdict({ env, r, t, last, summary, models });
  await transition(env.adapter, r.mapId, review.id, {
    event: 'complete',
    actor: r.agent,
    actorKind: 'agent',
    reason: `${verdict.id}: ${r.verdict}`,
    sessionId: r.sessionId,
    journal: env.journal,
  });
  if (verdict.sameModel === 'held') return { verdict, ...(await holdForOtherModel(env, { t, last, verdict })) };
  return { verdict, ...(await moveReviewed({ env, snap, t, last, verdict })) };
}

/** The review ticket `r` names and the ticket it reviews, which must still be waiting for review. */
async function reviewedTicket(env: VerifyEnv, snap: MapSnapshot, r: ReviewSubmission) {
  const review = snap.tickets.find((x) => x.id === r.reviewId);
  if (!review || review.type !== 'review' || !review.reviewOf)
    throw new OperationError(`${review?.key ?? r.reviewId} is not a review ticket`);
  if (review.state !== 'open') throw new OperationError(`${review.key} is already closed`);
  if (review.assignee !== r.agent) throw new OperationError(`claim ${review.key} before reviewing it`);
  const t = snap.tickets.find((x) => x.id === review.reviewOf);
  const byId = new Map(snap.tickets.map((x) => [x.id, x]));
  if (t && ticketPhase(t, byId, snap.map.mode) === 'verifying') return { review, t };
  if (t) await withdrawReviews(env.adapter, snap, t.id, { actor: CHECK_RUNNER, reason: `${t.key} left review` });
  throw new OperationError(`${t?.key ?? review.reviewOf} is no longer waiting for review`);
}

interface Reviewed {
  env: VerifyEnv;
  t: Ticket;
  last: VerificationAttempt;
}

/** Keeps the verdict next to the attempt and posts it on the reviewed ticket. */
async function recordVerdict(o: Reviewed & { r: ReviewSubmission; summary: string; models: ReviewModels }) {
  const { env, r, t, last, summary } = o;
  const verdict = writeVerdict(env.root, {
    v: 1,
    mapId: r.mapId,
    ticketId: t.id,
    attemptId: last.id,
    by: r.agent,
    byKind: 'agent',
    ...(r.sessionId ? { sessionId: r.sessionId } : {}),
    ...(r.origin ? { origin: r.origin } : {}),
    ...o.models,
    verdict: r.verdict,
    summary,
    findings: r.findings ?? [],
    at: Date.now(),
    ...(r.guides?.length ? { guides: r.guides } : {}),
    ...(r.codeReview ? { codeReview: r.codeReview } : {}),
  });
  const findings = verdict.findings.map(findingLine);
  const heading = `**Review ${verdict.id} of ${last.id}: ${r.verdict}**`;
  const pass = verdict.codeReview && `The reviewer's word: ${codeReviewLine(verdict.codeReview)}.`;
  const notes = [sameModelLine(verdict), pass].flatMap((line) => (line ? ['', line] : []));
  const body = [heading, '', summary, ...(findings.length ? ['', ...findings] : []), ...notes].join('\n');
  await env.adapter.comment(r.mapId, t.id, r.agent, body);
  return verdict;
}

/** Moves the reviewed ticket on: FAIL to rework, NEEDS_HUMAN to the trail lead, PASS to done or to what it still waits on. */
async function moveReviewed(
  m: Reviewed & { snap: MapSnapshot; verdict: VerificationVerdict },
): Promise<Omit<ReviewResult, 'verdict'>> {
  const { env, t, last, verdict } = m;
  const mapId = m.snap.map.id;
  const engine = {
    actor: CHECK_RUNNER,
    actorKind: 'engine' as const,
    reason: `${verdict.id} by ${verdict.by}: ${verdict.verdict}`,
    sessionId: last.sessionId,
    expect: 'verifying' as const,
    journal: env.journal,
  };
  if (verdict.verdict === 'FAIL') {
    await transition(env.adapter, mapId, t.id, { ...engine, event: 'review.fail', to: 'rework' });
    return { phase: 'rework' };
  }
  if (verdict.verdict === 'NEEDS_HUMAN') {
    await transition(env.adapter, mapId, t.id, { ...engine, event: 'review.needs_human', to: 'blocked' });
    return { phase: 'blocked' };
  }
  const { info, config } = levelFor(env.root, m.snap, t);
  const stale = await staleAction(env.root, config.config ?? DEFAULT_CONFIG, last);
  if (stale.action === 'reverify') {
    await transition(env.adapter, mapId, t.id, { ...engine, event: 'reverify', reason: stale.check.reason });
    const run = await verify(env, { mapId, ticket: t, info, sub: submissionOf(last) });
    void run.done.catch(() => {});
    return { phase: 'verifying', attemptId: run.attemptId };
  }
  if (info.level === 'checks+review+human' || waitsForHuman(last).length) {
    await transition(env.adapter, mapId, t.id, { ...engine, event: 'review.pass', to: 'verifying' });
    return { phase: 'verifying' };
  }
  const answer = {
    answer: last.resolution,
    summary: last.summary,
    author: last.agent,
    ...(last.supersedes ? { supersedes: last.supersedes } : {}),
  };
  await resolve(env.adapter, mapId, t.id, { ...engine, event: 'review.pass', ...answer });
  return { phase: 'done' };
}
