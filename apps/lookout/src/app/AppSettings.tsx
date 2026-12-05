import { SettingsPage } from '../features/settings';
import { SETUP_STEPS, setupPatch } from '../features/setup';
import type { Breakpoint, LookoutApi, LookoutModeApi } from '../hooks';
import { isRunning, type Prefs, type Runtime } from '../lib';
import type { useSettingsPage } from './useSettingsPage';

/** The Settings page for the active runtime, when open; it covers the zones and keeps the header. */
export function AppSettings(props: {
  rt: Runtime;
  api: LookoutApi;
  bp: Breakpoint;
  prefs: Prefs;
  update: (p: Partial<Prefs>) => void;
  settings: ReturnType<typeof useSettingsPage>;
  openTicket: (mapId: string, ticketId: string) => void;
  mode: LookoutModeApi;
  /** The project on screen, whose setup Open setup starts again. */
  project: string | undefined;
}) {
  const { rt, api, settings } = props;
  if (!settings.route) return null;
  return (
    <SettingsPage
      bp={props.bp}
      route={settings.route}
      onShow={settings.show}
      onClose={settings.close}
      data={{
        prefs: props.prefs,
        update: props.update,
        activeTracker: rt.kind,
        location: rt.adapter.location,
        map: api.snap?.map,
        onMapMode: api.actions.setMode,
        snaps: Object.values(api.allSnaps),
        answered: api.activity.answered,
        onModelMatching: api.actions.setModelMatching,
        lookoutMode: { mode: props.mode.mode, setMode: props.mode.setMode },
        agentConnected: api.activity.sessions.some(isRunning),
        onOpenSetup: (step) => {
          if (props.project) props.update(setupPatch(props.prefs, props.project, step ?? SETUP_STEPS[0]));
          settings.close();
        },
        onOpenTicket: (mapId, ticketId) => {
          settings.dismiss();
          props.openTicket(mapId, ticketId);
        },
      }}
    />
  );
}
