import { runFlows } from '../flows/runFlows';
import type { AttemptFlows } from '../model/flowResult';
import { flowsToWalk } from './flowsToWalk';
import type { GradeInput } from './gradeAttempt';
import { storedCheckEnvNames } from './storedCheckEnvNames';

/**
 * The user flows of a passing local completion, when there are any to walk (flowsToWalk.ts), walked here in the
 * worktree the checks ran in (flows/runFlows.ts). Undefined when there is nothing to walk.
 */
export async function walkFlows(i: GradeInput): Promise<AttemptFlows | undefined> {
  const walk = flowsToWalk({ root: i.root, mapId: i.mapId, ticketId: i.ticketId, config: i.config.config });
  if (!walk) return undefined;
  if ('notRun' in walk) return { results: [], notRun: walk.notRun };
  return runFlows({
    root: i.root,
    repoRoot: i.repoRoot,
    mapId: i.mapId,
    ticketId: i.ticketId,
    attemptId: i.attemptId,
    app: walk.app,
    criteria: walk.criteria,
    envNames: storedCheckEnvNames(i.root),
    signal: i.signal,
  });
}
