import type { Prefs, TrackerChoice } from '../../lib';
import { managedSignIn } from '../../lib/managedSignIn';
import { knownStep, SetupWizard } from '../setup';
import { Onboarding } from './Onboarding';

/**
 * First run: where trails live (Onboarding), then the setup wizard (checks, branches, the agent, Slack). A server that
 * keeps the trails itself (managed.tracker) asks neither: it has its own setup guide. The wizard waits while Settings
 * is open (`covered`), so a step that sends someone there comes back when they close it.
 */
export function FirstRun(props: {
  prefs: Prefs;
  update: (p: Partial<Prefs>) => void;
  activeTracker: TrackerChoice;
  connected: boolean;
  covered: boolean;
  openSettings: (section: string) => void;
}) {
  const { prefs, update } = props;
  if (managedSignIn()?.tracker) return null;
  if (!prefs.onboarded) return <Onboarding prefs={prefs} update={update} activeTracker={props.activeTracker} />;
  const step = knownStep(prefs.setupStep);
  if (!step || props.covered) return null;
  return (
    <SetupWizard
      step={step}
      go={(setupStep) => update({ setupStep })}
      agent={prefs.agent}
      onAgent={(agent) => update({ agent })}
      connected={props.connected}
      openSettings={props.openSettings}
    />
  );
}
