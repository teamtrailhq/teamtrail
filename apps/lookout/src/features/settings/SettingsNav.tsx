import { LabelLine } from '../../components/ui';
import { cx } from '../../lib';
import { ADVANCED_GROUPS } from './AdvancedGroup';
import { SETTINGS_GROUPS } from './settingsGroups';
import type { SettingsGroupId, SettingsSectionId } from './types';

const TOP: SettingsGroupId[] = ['basics', 'you', 'advanced'];
const groupOf = (id: SettingsGroupId) => SETTINGS_GROUPS.find((g) => g.id === id)!;

/**
 * The Settings side nav: Basics, You and Advanced as headings. Advanced opens to its groups (This trail, Project,
 * Attention & alerts, All projects), and the group open lists its sections under it, smaller and indented. On a phone
 * it is the whole first screen, one row per heading (its name and one line on what it's for), drilling into it.
 */
export function SettingsNav(props: {
  current?: SettingsGroupId;
  section?: SettingsSectionId;
  onPick: (group: SettingsGroupId) => void;
  onSection: (group: SettingsGroupId, section: SettingsSectionId) => void;
  drill?: boolean;
}) {
  const inAdvanced = props.current === 'advanced' || ADVANCED_GROUPS.includes(props.current as SettingsGroupId);
  if (props.drill) {
    return (
      <nav className="sp-nav sp-drill" aria-label="Settings groups">
        <ul>
          {TOP.map(groupOf).map((g) => (
            <li key={g.id}>
              <button type="button" className="sp-drill-row" onClick={() => props.onPick(g.id)}>
                <LabelLine className="sp-drill-label" parts={[g.label]} />
                <span className="sp-drill-why">{g.blurb}</span>
                <span className="sp-drill-chev" aria-hidden="true">
                  ›
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  const item = (id: SettingsGroupId, sub: boolean) => {
    const g = groupOf(id);
    const on = id === props.current;
    const open = id === 'advanced' ? inAdvanced : on;
    return (
      <li key={id}>
        <button
          type="button"
          className={cx(sub ? 'sp-grp sp-grp-sub' : 'sp-grp', on && 'on')}
          aria-current={on ? 'page' : undefined}
          aria-expanded={id === 'advanced' || g.sections.length ? open : undefined}
          onClick={() => props.onPick(id)}
        >
          {(id === 'advanced' || g.sections.length > 0) && (
            <span className="sp-chev" aria-hidden="true">
              ›
            </span>
          )}
          {g.label}
        </button>
        {open && id === 'advanced' && <ul className="sp-subs">{ADVANCED_GROUPS.map((a) => item(a, true))}</ul>}
        {open && sub && g.sections.length > 0 && (
          <ul className="sp-subs">
            {g.sections.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={cx('sp-sub', props.section === s.id && 'on')}
                  onClick={() => props.onSection(g.id, s.id)}
                >
                  {s.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };
  return (
    <nav className="sp-nav" aria-label="Settings groups">
      <ul>{TOP.map((id) => item(id, false))}</ul>
    </nav>
  );
}
