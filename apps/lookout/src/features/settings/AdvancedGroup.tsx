import { SECTION_SCOPE } from './sectionScope';
import { SettingRow } from './SettingRow';
import { SETTINGS_GROUPS } from './settingsGroups';
import type { SettingsGroupId, SettingsSectionId } from './types';

/** The groups Advanced holds, in its order. */
export const ADVANCED_GROUPS: SettingsGroupId[] = ['trail', 'project', 'alerts', 'projects'];

/** What Basics already has a row for, so Advanced doesn't list it twice. */
const IN_BASICS = new Set<SettingsSectionId>(['verification', 'workspaces', 'slack', 'tracker', 'setup']);

/**
 * Settings → Advanced: every other setting, one line each under its group, with what it decides and when a change
 * applies. Open shows it on its own, with a way back here.
 */
export function AdvancedGroup({ open }: { open: (section: SettingsSectionId) => void }) {
  return (
    <>
      {ADVANCED_GROUPS.map((id) => {
        const g = SETTINGS_GROUPS.find((x) => x.id === id)!;
        const rows = g.sections.filter((s) => !IN_BASICS.has(s.id));
        return (
          <section key={id} className="set-group">
            <h3 className="t-row-title">{g.label}</h3>
            <ul className="set-rows">
              {rows.map((s) => (
                <SettingRow
                  key={s.id}
                  title={s.title}
                  now={s.decides}
                  scope={SECTION_SCOPE[s.id]?.tag}
                  action="Open"
                  onOpen={() => open(s.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
