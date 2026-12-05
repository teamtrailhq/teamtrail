import { FirstRun } from '../features/settings';
import type { LookoutApi } from '../hooks';
import { createTrail, isRunning, type Prefs, type Runtime } from '../lib';
import type { useSettingsPage } from './useSettingsPage';

/** First run over the Lookout: the tracker, then the setup wizard, waiting behind Settings while it is open. */
export function AppFirstRun(props: {
  rt: Runtime;
  api: LookoutApi;
  prefs: Prefs;
  update: (p: Partial<Prefs>) => void;
  settings: ReturnType<typeof useSettingsPage>;
  project: string | undefined;
}) {
  const { settings } = props;
  return (
    <FirstRun
      prefs={props.prefs}
      update={props.update}
      activeTracker={props.rt.kind}
      project={props.project}
      connected={props.api.activity.sessions.some(isRunning)}
      covered={!!settings.route}
      hasTrail={props.api.maps.length > 0}
      loaded={props.api.loaded}
      createTrail={(input) => createTrail(props.rt.adapter, input)}
      showTrail={(id) => props.api.actions.selectMap(id)}
    />
  );
}
