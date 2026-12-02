import { readCriteria } from '../criteria/criteriaStore';
import { runFlows } from '../flows/runFlows';
import type { AttemptFlows } from '../model/flowResult';
import type { GradeInput } from './gradeAttempt';
import { storedCheckEnvNames } from './storedCheckEnvNames';

/**
 * The user flows of a passing completion, when there are any to walk: the approved config sets `app`, and the
 * ticket's criteria, as the trail lead confirmed them here, have flows. Criteria nobody confirmed aren't walked: a
 * flow the agent could still edit proves nothing. Undefined when there is nothing to walk.
 */
export async function walkFlows(i: GradeInput): Promise<AttemptFlows | undefined> {
  const app = i.config.config?.app;
  const entry = readCriteria(i.root, i.mapId).find((t) => t.ticketId === i.ticketId);
  if (!entry?.confirmed || !entry.criteria.some((c) => c.flow?.length)) return undefined;
  if (!app) return { results: [], notRun: 'verification.json says nothing about how to start the app (app)' };
  return runFlows({
    root: i.root,
    repoRoot: i.repoRoot,
    mapId: i.mapId,
    ticketId: i.ticketId,
    attemptId: i.attemptId,
    app,
    criteria: entry.criteria,
    envNames: storedCheckEnvNames(i.root),
    signal: i.signal,
  });
}
