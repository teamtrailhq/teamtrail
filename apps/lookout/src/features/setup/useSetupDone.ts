import { useReadiness } from '../readiness';
import { useSlackStatus } from '../slack';
import { useWorkspaces } from '../workspaces';
import type { SetupStep } from './setupSteps';

/** Which steps are set up in this repo now, whatever the wizard was clicked through: each from its own record. */
export type SetupDone = Record<SetupStep | 'tracker', boolean>;

/**
 * The stepper's ticks: the tracker (chosen before the wizard opens), checks that can run with nothing blocking,
 * a branch choice saved in workspaces.json, an agent connected now, and Slack connected. Each loads live, so a
 * step set in Settings is ticked when setup comes back.
 */
export function useSetupDone(connected: boolean): SetupDone {
  const readiness = useReadiness().view?.readiness;
  const workspaces = useWorkspaces().view;
  const [slack] = useSlackStatus();
  return {
    tracker: true,
    checks: !!readiness?.read && readiness.blocking === 0,
    branches: !!workspaces?.exists,
    agent: connected,
    slack: !!slack?.connected,
  };
}
