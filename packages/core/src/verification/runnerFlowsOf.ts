import type { AttemptFlows } from '../model/flowResult';
import type { RunnerFlows, RunnerReport } from './checkRunner';
import type { flowsToWalk } from './flowsToWalk';
import { runnerFlows } from './runnerFlows';

/**
 * A remote completion's user flows as this machine keeps them: none to walk, why none could be (no `app`), or what the
 * runner walked, only once its checks passed (as when they are walked here).
 */
export function runnerFlowsOf(o: {
  walk: ReturnType<typeof flowsToWalk>;
  asked: RunnerFlows | undefined;
  pass: boolean;
  report: RunnerReport;
  at: { root: string; mapId: string; ticketId: string; attemptId: string };
  runner: string;
}): AttemptFlows | undefined {
  if (!o.walk || !o.pass) return undefined;
  if ('notRun' in o.walk) return { results: [], notRun: o.walk.notRun };
  return runnerFlows({
    ...o.at,
    runner: o.runner,
    asked: (o.asked?.flows ?? []).map((f) => f.criterion),
    report: o.report,
  });
}
