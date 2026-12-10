import type { IncomingMessage, ServerResponse } from 'node:http';
import { journalFile } from '../history/journalFile';
import { levelOf } from '../model/lifecycle';
import { OperationError } from '../planning/operations/operationError';
import { approvalItems } from '../verification/approvals';
import { operatorAction, type OperatorAction, type OperatorRequest } from '../verification/operatorActions';
import { ticketEvidence } from '../verification/ticketEvidence';
import { levelFor } from '../verification/verifyCompletion';
import { handleEvidenceFile } from './evidenceFileRoutes';
import { BadRequest, readJson, sendJson } from './http';
import { lookoutVia } from './lookoutVia';
import type { RouteContext } from './routeContext';
import { ELSEWHERE } from './thisMachineRoutes';
import { crossSite } from './trackerErrors';
import { putApp } from './verificationAppRoute';
import { putCodeReview } from './verificationCodeReviewRoute';
import { handleChecksConfig } from './verificationConfigRoute';
import { handleGates } from './verificationGatesRoute';
import { putScope } from './verificationScopeRoute';

/** Verification settings the trail lead sets from the Lookout, each approved as it's saved. */
const SETTINGS = new Map([
  ['/verification/scope', putScope],
  ['/verification/code-review', putCodeReview],
  ['/verification/app', putApp],
  ['/verification/gates', handleGates],
]);
const ACTIONS = new Set<OperatorAction>(['rerun', 'approve', 'accept', 'rework', 'unblock', 'level', 'verify-again']);
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

function request(b: Record<string, unknown>): OperatorRequest {
  const mapId = str(b.mapId);
  if (!mapId || !ACTIONS.has(b.action as OperatorAction))
    throw new BadRequest('"mapId" and a known "action" are required');
  const level = b.level === null ? null : levelOf(b.level);
  if (b.action === 'level' && level === undefined) throw new BadRequest('"level" must be a verification level or null');
  return {
    action: b.action as OperatorAction,
    mapId,
    ticketId: str(b.ticketId),
    by: str(b.by) ?? 'trail lead',
    reason: str(b.reason),
    to: b.to === 'ready' || b.to === 'rework' ? b.to : undefined,
    ...(b.action === 'level' ? { level } : {}),
  };
}

/**
 * Verification routes of the bridge:
 *   GET  /verification/config                     the parsed `verification.json`, read-only, and whether the trail
 *                                                 lead approved its commands on this machine (`approval`)
 *   GET  /verification/ticket?mapId=&ticketId=    level, attempts and verdicts (newest first), the run in progress
 *   GET  /verification/log?path=                  the end of a check log under `.evidence/`
 *   GET  /verification/screenshot?path=           a screenshot kept with an attempt, `{ type, data }` (base64)
 *   GET  /verification/inbox                      tickets waiting on the trail lead (ApprovalItem[]), every trail
 *   POST /verification/action                     OperatorRequest → `{ attemptId? }`
 *   PUT  /verification/config                     `{checks: [{name, run}], base, acknowledged?}`: the trail lead
 *                                                 sets the check commands and approves them in one step
 *                                                 (verification/setChecks.ts); this machine only, never an agent's
 *                                                 token (thisMachineRoutes.ts), over the file as they loaded it.
 *   PUT  /verification/code-review                `{on, base}`: whether reviewers run their own code review first
 *   GET  /verification/gates                      what the gates held or would have, the last two weeks (GateLog)
 *   PUT  /verification/gates                      `{gate, mode, base}`: one gate off, observe or enforce, approved
 *                                                 in the same step (verification/setGateMode.ts); this machine only.
 */
export async function handleVerification(
  { root, active, local, repoFiles }: RouteContext & { local?: boolean },
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<boolean> {
  const p = url.pathname;
  const q = (k: string) => url.searchParams.get(k) ?? '';
  if (p === '/verification/config') return handleChecksConfig({ root, local, repoFiles }, req, res);
  const setting = SETTINGS.get(p);
  if (setting) return setting({ root, active, local }, req, res);
  if (p === '/verification/ticket' && req.method === 'GET') {
    if (!q('mapId') || !q('ticketId')) throw new BadRequest('"mapId" and "ticketId" are required');
    const snap = await (await active()).loadMap(q('mapId'));
    const t = snap.tickets.find((x) => x.id === q('ticketId'));
    if (!t) return (sendJson(res, 404, { error: 'ticket not found' }), true);
    sendJson(res, 200, { level: levelFor(root, snap, t).info, ...ticketEvidence(root, snap.map.id, t.id) });
    return true;
  }
  if (p === '/verification/inbox' && req.method === 'GET') {
    const adapter = await active();
    const maps = await adapter.listMaps();
    const snaps = await Promise.all(maps.map((m) => adapter.loadMap(m.id)));
    sendJson(res, 200, { items: snaps.flatMap((s) => approvalItems(root, s)).sort((a, b) => a.at - b.at) });
    return true;
  }
  if (req.method === 'GET' && handleEvidenceFile(root, p, q('path'), res)) return true;
  if (p === '/verification/action' && req.method === 'POST') {
    if (crossSite(req)) return (sendJson(res, 403, { error: 'cross-site request refused' }), true);
    // Given in the Lookout: this route says how, whatever the body says (lookoutVia.ts).
    const r = { ...request(await readJson<Record<string, unknown>>(req, '{}')), via: lookoutVia(req) };
    // Approving, rejecting and re-running are steering. How much proof a trail or ticket needs is a trust setting.
    if (r.action === 'level' && local === false)
      return (sendJson(res, 403, { error: ELSEWHERE, elsewhere: true }), true);
    try {
      sendJson(res, 200, await operatorAction({ adapter: await active(), root, journal: journalFile(root) }, r));
    } catch (e) {
      if (!(e instanceof OperationError)) throw e;
      sendJson(res, 409, { error: e.message });
    }
    return true;
  }
  return false;
}
