import { readCriteria } from '../criteria/criteriaStore';
import type { VerificationAttempt, VerificationConfig } from '../model/verification';
import { gateModeFor } from '../verification/gateModeFor';
import { recordGate } from '../verification/recordGate';

/** The gate's line: which criteria weren't walked, and why when Teamtrail knows. */
export const unwalkedReason = (u: { criteria: string[]; why?: string }) =>
  `${u.criteria.join(', ')} ${u.criteria.length === 1 ? "wasn't" : "weren't"} walked by Teamtrail${u.why ? ` (${u.why})` : ''}`;

/**
 * The `user-flows` gate on a passing attempt, before it is written: a criterion a user can see (kind `e2e`) that
 * Teamtrail didn't walk and pass (no flow written, no app set, it didn't start) rests on the agent's word. Under
 * `observe` (the default) that is journaled and the pass counts; under `enforce` the ticket waits for the trail lead
 * (outcome.ts), who accepts the pass or sends it back. A failed flow already failed the attempt. Only the approved
 * config sets the mode.
 */
export function withFlowsGate(
  root: string,
  a: VerificationAttempt,
  config: VerificationConfig | undefined,
): VerificationAttempt {
  if (a.result !== 'pass') return a;
  const mode = gateModeFor(config, 'user-flows');
  if (mode === 'off') return a;
  const entry = readCriteria(root, a.mapId).find((t) => t.ticketId === a.ticketId);
  const walked = new Set((a.flows?.results ?? []).filter((r) => r.status === 'passed').map((r) => r.criterion));
  const criteria = (entry?.criteria ?? []).filter((c) => c.kind === 'e2e' && !walked.has(c.id)).map((c) => c.id);
  if (!criteria.length) return a;
  const userFlows = { mode, criteria, ...(a.flows?.notRun ? { why: a.flows.notRun } : {}) };
  recordGate({
    root,
    mapId: a.mapId,
    gate: 'user-flows',
    mode,
    reason: unwalkedReason(userFlows),
    ticket: { id: a.ticketId, key: a.ticketKey },
  });
  return { ...a, userFlows };
}

/** The pass waits for the trail lead because e2e criteria weren't walked and the gate enforces it. */
export const heldAsUnwalked = (a?: Pick<VerificationAttempt, 'result' | 'userFlows'>) =>
  a?.result === 'pass' && a.userFlows?.mode === 'enforce';
