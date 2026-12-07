import type { IncomingMessage, ServerResponse } from 'node:http';
import { riskItems } from '../discovery/briefRisks';
import { readBrief } from '../discovery/briefStore';
import { readBriefRisks } from '../discovery/readBriefRisks';
import { setRiskAccepted } from '../discovery/riskAcceptances';
import { journalFile } from '../history/journalFile';
import { TRUST_JOURNAL } from '../model/lifecycle';
import { BadRequest, readJson, sendJson } from './http';
import type { RouteContext } from './routeContext';

const ACTIONS: Record<string, 'accept' | 'reopen' | undefined> = {
  '/briefs/risks/accept': 'accept',
  '/briefs/risks/reopen': 'reopen',
};

const trailId = (v: unknown) => typeof v === 'string' && /^[\w.-]{1,200}$/.test(v) && !v.includes('..');

/**
 * `/briefs/risks` routes: GET `?mapId=` gives where each risk of the trail's brief stands (readBriefRisks.ts); POST
 * `/briefs/risks/accept` (`mapId`, `risk`: its text as the page showed it, `reason`) is the trail lead's Accept the
 * risk, and `/briefs/risks/reopen` takes it back. Both journaled under `_trust`. Display only: no gate reads them.
 */
export async function handleBriefRisks(
  { root, active }: RouteContext,
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
) {
  if (!url.pathname.startsWith('/briefs/risks')) return false;
  if (url.pathname === '/briefs/risks' && req.method === 'GET') {
    const mapId = url.searchParams.get('mapId');
    if (!trailId(mapId)) throw new BadRequest('"mapId" is required');
    const snap = await (await active()).loadMap(mapId!).catch(() => undefined);
    sendJson(res, 200, { risks: readBriefRisks(root, mapId!, snap?.tickets ?? []) });
    return true;
  }
  const action = ACTIONS[url.pathname];
  if (!action || req.method !== 'POST') return false;
  const b = await readJson<{ mapId?: unknown; risk?: unknown; reason?: unknown }>(req, '{}');
  if (!trailId(b.mapId)) throw new BadRequest('"mapId" is required');
  const r = await decide({ root, active }, action, b);
  sendJson(res, r.status, r.body);
  return true;
}

/** Accept the risk (with its reason) or take it back: only a risk the brief names now, journaled under `_trust`. */
async function decide(
  { root, active }: Pick<RouteContext, 'root' | 'active'>,
  action: 'accept' | 'reopen',
  b: { mapId?: unknown; risk?: unknown; reason?: unknown },
): Promise<{ status: number; body: unknown }> {
  const mapId = b.mapId as string;
  const risk = typeof b.risk === 'string' ? b.risk : '';
  const reason = typeof b.reason === 'string' ? b.reason.trim().slice(0, 1000) : '';
  if (action === 'accept' && !reason) throw new BadRequest('Say why the risk is acceptable');
  // the page sends the text it showed: a brief resubmitted since may not name it any more
  if (!riskItems(readBrief(root, mapId)?.sections.risks ?? '').includes(risk))
    return { status: 409, body: { error: 'The brief changed: that risk is no longer in it. Review it again.' } };
  setRiskAccepted(root, mapId, risk, action === 'accept' ? reason : undefined);
  journalFile(root).append({
    v: 1,
    kind: 'trust',
    at: Date.now(),
    mapId: TRUST_JOURNAL,
    action: action === 'accept' ? 'risk-accepted' : 'risk-reopened',
    subject: `risk of trail ${mapId}: ${risk.slice(0, 200)}`,
    actor: 'trail lead',
    actorKind: 'trail lead',
    ...(reason ? { reason } : {}),
  });
  const snap = await (await active()).loadMap(mapId).catch(() => undefined);
  return { status: 200, body: { risks: readBriefRisks(root, mapId, snap?.tickets ?? []) } };
}
