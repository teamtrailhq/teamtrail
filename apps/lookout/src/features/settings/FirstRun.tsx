import { useState } from 'react';
import type { Prefs, TrackerChoice } from '../../lib';
import { managedSignIn } from '../../lib/managedSignIn';
import { SetupWizard, setupPatch, setupStepFor, useFreshProject } from '../setup';
import type { NewTrailInput } from '../trail/useTrailDraft';
import { Onboarding } from './Onboarding';

/**
 * First run: where trails live (Onboarding), then the setup wizard (checks, the agent, the first trail). A server that
 * keeps the trails itself (managed.tracker) asks neither: it has its own setup guide. The wizard waits while Settings
 * is open (`covered`), so a step that sends someone there comes back when they close it. It opens in every project
 * this browser hasn't finished or put setup off in, the first run's or not, and again in one whose tracker folder was
 * made anew since setup was finished there (no trails, no checks file: useFreshProject.ts).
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
  /** The project's trails have loaded. */
  loaded: boolean;
  createTrail: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
  showTrail: (id: string) => void;
}) {
  const { prefs, update } = props;
  const fresh = useFreshProject({ project: props.project, loaded: props.loaded, hasTrail: props.hasTrail });
  // whether setup moved on this page: a step saved by an earlier one reopens at the checks while nothing is set up
  const [movedHere, setMovedHere] = useState(false);
  if (managedSignIn()?.tracker) return null;
  if (!prefs.onboarded) return <Onboarding prefs={prefs} update={update} activeTracker={props.activeTracker} />;
  const { project } = props;
  const step = setupStepFor(prefs, project, { fresh, movedHere });
  if (!project || !step || props.covered) return null;
  return (
    <SetupWizard
      step={step}
      go={(next) => {
        setMovedHere(true);
        update(setupPatch(prefs, project, next, fresh));
      }}
      agent={prefs.agent}
      onAgent={(agent) => update({ agent })}
      connected={props.connected}
      hasTrail={props.hasTrail}
      createTrail={props.createTrail}
      showTrail={props.showTrail}
    />
  );
}
