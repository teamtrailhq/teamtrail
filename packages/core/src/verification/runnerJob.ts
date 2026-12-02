import type { KnownFailure } from '../model/mainChecks';
import type { VerificationConfig } from '../model/verification';
import type { CheckRunJob, RunnerCheck } from './checkRunner';
import { flowsToWalk } from './flowsToWalk';
import type { VerifyJob } from './verifyCompletion';

/**
 * The job a runner is sent for a remote completion: the approved checks asked, and the user flows to walk when the
 * ticket's confirmed criteria have any and `app` says how to start the app. Returns what flowsToWalk found too.
 */
export function runnerJob(o: {
  root: string;
  job: VerifyJob;
  attemptId: string;
  config: VerificationConfig;
  asked: RunnerCheck[];
  known: KnownFailure[];
  signal?: AbortSignal;
}) {
  const { job, config } = o;
  const walk = flowsToWalk({ root: o.root, mapId: job.mapId, ticketId: job.ticket.id, config });
  const flows =
    walk && 'app' in walk
      ? {
          app: walk.app,
          flows: walk.criteria.flatMap((c) => (c.flow?.length ? [{ criterion: c.id, steps: c.flow }] : [])),
        }
      : undefined;
  const runJob: CheckRunJob = {
    mapId: job.mapId,
    ticketId: job.ticket.id,
    ticketKey: job.ticket.key,
    attemptId: o.attemptId,
    checks: o.asked,
    totalTimeoutSec: config.totalTimeoutSec,
    // a known failure on main must not stop the checks after it
    failFast: config.failFast && !o.known.length,
    ...(job.sub.origin ? { origin: job.sub.origin } : {}),
    ...(job.sub.pr ? { pr: job.sub.pr } : {}),
    ...(job.sub.declaredPaths ? { declaredPaths: job.sub.declaredPaths } : {}),
    ...(flows ? { flows } : {}),
    signal: o.signal,
  };
  return { runJob, walk };
}
