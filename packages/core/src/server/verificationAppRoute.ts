import type { IncomingMessage, ServerResponse } from 'node:http';
import { OperationError } from '../planning/operations/operationError';
import { setApp } from '../verification/setApp';
import { StaleChecks } from '../verification/setChecks';
import { BadRequest, readJson, sendJson } from './http';
import { personOfRequest } from './requestPerson';
import { ELSEWHERE } from './thisMachineRoutes';
import { crossSite } from './trackerErrors';

/**
 * `PUT /verification/app` `{app, base, acknowledged?}`: the trail lead sets how Teamtrail starts the app for user
 * flows (`app: null` removes it) and approves verification.json in the same step (verification/setApp.ts). This
 * machine only, never cross-site; who did it is the sign-in's person, never the body's. 409 when the file changed.
 */
export async function putApp(o: { root: string; local?: boolean }, req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'PUT') return false;
  if (crossSite(req)) return (sendJson(res, 403, { error: 'cross-site request refused' }), true);
  if (o.local === false) return (sendJson(res, 403, { error: ELSEWHERE, elsewhere: true }), true);
  const b = await readJson<{ app?: unknown; base?: unknown; acknowledged?: unknown }>(req, '{}');
  if (typeof b.base !== 'string' || b.app === undefined) throw new BadRequest('"app" and "base" are required');
  try {
    const by = personOfRequest(req)?.name ?? 'trail lead';
    const approval = setApp({ root: o.root, app: b.app, base: b.base, by, acknowledged: b.acknowledged === true });
    sendJson(res, 200, { approval: { state: approval.state, waiting: approval.waiting }, hash: approval.hash });
  } catch (e) {
    if (!(e instanceof OperationError)) throw e;
    sendJson(res, e instanceof StaleChecks ? 409 : 400, { error: e.message });
  }
  return true;
}
