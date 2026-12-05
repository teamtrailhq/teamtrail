import { SECTION_SCOPE } from './sectionScope';
import { SettingsGroupBody } from './SettingsGroupBody';
import { OnlySection } from './slotContext';
import type { SettingsData, SettingsGroup, SettingsRoute, SettingsSectionId } from './types';

/**
 * One setting on its own, opened from Basics or Advanced: ← back there, its name and what it decides, when a change
 * applies, then the section as its group renders it (every other slot renders nothing).
 */
export function SectionAlone(props: {
  group: SettingsGroup;
  section: SettingsSectionId;
  from: 'basics' | 'advanced';
  data: SettingsData;
  route: SettingsRoute;
  back: () => void;
}) {
  const s = props.group.sections.find((x) => x.id === props.section);
  const scope = SECTION_SCOPE[props.section];
  return (
    <>
      <header className="sp-pane-head">
        <button type="button" className="d-more sp-back" onClick={props.back}>
          ← {props.from === 'basics' ? 'Basics' : 'Advanced'}
        </button>
        <h2 className="sp-title t-title" tabIndex={-1}>
          {s?.title ?? props.group.label}
        </h2>
        {s && <p className="sp-intro t-meta">{s.decides}</p>}
      </header>
      {scope && (
        <p className="set-scope-note">
          <span className="set-scope on">{scope.tag}</span>
          <span className="t-body">{scope.line}</span>
        </p>
      )}
      <OnlySection.Provider value={props.section}>
        <SettingsGroupBody group={props.group.id} data={props.data} route={props.route} open={() => undefined} />
      </OnlySection.Provider>
    </>
  );
}
