import type { Prefs, TrackerChoice } from '../../lib';
import { managedSignIn } from '../../lib/managedSignIn';
import { SetupWizard, setupPatch, setupStepFor } from '../setup';
import type { NewTrailInput } from '../trail/useTrailDraft';
import { Onboarding } from './Onboarding';

/**
 * First run: where trails live (Onboarding), then the setup wizard (checks, the agent, the first trail). A server that
 * keeps the trails itself (managed.tracker) asks neither: it has its own setup guide. The wizard waits while Settings
 * is open (`covered`), so a step that sends someone there comes back when they close it. It opens in every project
 * this browser hasn't finished or put setup off in, the first run's or not.
 */
export function FirstRun(props: {
  prefs: Prefs;
  update: (p: Partial<Prefs>) => void;
  activeTracker: TrackerChoice;
  /** The project on screen; the wizard waits until it is known, since setup is kept per project. */
  project: string | undefined;
  connected: boolean;
  covered: boolean;
  hasTrail: boolean;
  createTrail: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
  showTrail: (id: string) => void;
}) {
  const { prefs, update } = props;
  if (managedSignIn()?.tracker) return null;
  if (!prefs.onboarded) return <Onboarding prefs={prefs} update={update} activeTracker={props.activeTracker} />;
  const { project } = props;
  const step = setupStepFor(prefs, project);
  if (!project || !step || props.covered) return null;
  return (
    <SetupWizard
      step={step}
      go={(next) => update(setupPatch(prefs, project, next))}
      agent={prefs.agent}
      onAgent={(agent) => update({ agent })}
      connected={props.connected}
      hasTrail={props.hasTrail}
      createTrail={props.createTrail}
      showTrail={props.showTrail}
    />
  );
}
