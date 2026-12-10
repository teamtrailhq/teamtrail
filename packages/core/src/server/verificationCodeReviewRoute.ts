import type { IncomingMessage, ServerResponse } from 'node:http';
import { OperationError } from '../planning/operations/operationError';
import { StaleChecks } from '../verification/setChecks';
import { setCodeReview } from '../verification/setCodeReview';
import { BadRequest, readJson, sendJson } from './http';
import { personOfRequest } from './requestPerson';
import { ELSEWHERE } from './thisMachineRoutes';
import { crossSite } from './trackerErrors';

/**
 * `PUT /verification/code-review` `{on, base}`: the trail lead has reviewers run their own code review first, or
 * stops it, and approves verification.json in the same step (verification/setCodeReview.ts). This machine only, never
 * cross-site; who did it is the sign-in's person, never the body's. 409 when the file changed since `base`.
 */
export async function putCodeReview(o: { root: string; local?: boolean }, req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'PUT') return false;
  if (crossSite(req)) return (sendJson(res, 403, { error: 'cross-site request refused' }), true);
  if (o.local === false) return (sendJson(res, 403, { error: ELSEWHERE, elsewhere: true }), true);
  const b = await readJson<{ on?: unknown; base?: unknown }>(req, '{}');
  if (typeof b.base !== 'string') throw new BadRequest('"on" and "base" are required');
  try {
    const by = personOfRequest(req)?.name ?? 'trail lead';
    const approval = setCodeReview({ root: o.root, on: b.on, base: b.base, by });
    sendJson(res, 200, { approval: { state: approval.state, waiting: approval.waiting }, hash: approval.hash });
  } catch (e) {
    if (!(e instanceof OperationError)) throw e;
    sendJson(res, e instanceof StaleChecks ? 409 : 400, { error: e.message });
  }
  return true;
}
