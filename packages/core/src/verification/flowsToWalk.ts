import type { Criterion } from '../criteria/criteria';
import { readCriteria } from '../criteria/criteriaStore';
import type { AppSpec } from '../model/app';
import type { VerificationConfig } from '../model/verification';

/**
 * What a completion has to walk: the ticket's criteria with a flow, as the trail lead confirmed them here, and how to
 * start the app. Undefined when there is nothing to walk; `notRun` when there is but no `app` says how. Criteria nobody
 * confirmed aren't walked: a flow the agent could still edit proves nothing.
 */
export function flowsToWalk(o: {
  root: string;
  mapId: string;
  ticketId: string;
  config: VerificationConfig | undefined;
}): { app: AppSpec; criteria: Criterion[] } | { notRun: string } | undefined {
  const entry = readCriteria(o.root, o.mapId).find((t) => t.ticketId === o.ticketId);
  if (!entry?.confirmed || !entry.criteria.some((c) => c.flow?.length)) return undefined;
  const app = o.config?.app;
  if (!app) return { notRun: 'verification.json says nothing about how to start the app (app)' };
  return { app, criteria: entry.criteria };
}
