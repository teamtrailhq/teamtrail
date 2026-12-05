import { useReadiness } from '../readiness';
import type { SetupStep } from './setupSteps';

/** Which steps are set up in this repo now, whatever the wizard was clicked through: each from its own record. */
export type SetupDone = Record<SetupStep, boolean>;

/**
 * The stepper's ticks: checks that can run with nothing blocking, an agent connected now, and a trail on the map.
 * Checks load live, so checks set in Settings are ticked when setup comes back.
 */
export function useSetupDone(o: { connected: boolean; hasTrail: boolean }): SetupDone {
  const readiness = useReadiness().view?.readiness;
  return {
    checks: !!readiness?.read && readiness.blocking === 0,
    agent: o.connected,
    trail: o.hasTrail,
  };
}
