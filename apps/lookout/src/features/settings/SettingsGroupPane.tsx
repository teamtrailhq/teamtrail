import { useEffect, useRef } from 'react';
import { ownerGroup } from './ownerGroup';
import { SectionAlone } from './SectionAlone';
import { SettingsGroupBody } from './SettingsGroupBody';
import type { SettingsData, SettingsGroup, SettingsRoute, SettingsSectionId } from './types';

/**
 * One Settings group: its heading and intro line over its sections, or one section on its own when Basics or
 * Advanced opened it. Focus moves to the heading when the group changes; a deep link to a section scrolls there
 * instead of to the top.
 */
export function SettingsGroupPane(props: {
  group: SettingsGroup;
  data: SettingsData;
  route: SettingsRoute;
  onShow: (route: SettingsRoute) => void;
}) {
  const { group, route } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const alone = route.from && route.section ? { from: route.from, section: route.section } : undefined;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const target = !route.from && route.section && document.getElementById(`settings-${route.section}`);
    if (target) target.scrollIntoView({ block: 'start' });
    else pane.current?.scrollTo({ top: 0 });
  }, [group.id, route.section, route.from]);
  const open = (from: 'basics' | 'advanced') => (section: SettingsSectionId) =>
    props.onShow({ group: ownerGroup(section), section, from });
  return (
    <div className="sp-pane" ref={pane}>
      <div className="sp-pane-in">
        {alone ? (
          <SectionAlone
            group={group}
            section={alone.section}
            from={alone.from}
            data={props.data}
            route={route}
            back={() => props.onShow({ group: alone.from })}
          />
        ) : (
          <>
            <header className="sp-pane-head">
              <h2 className="sp-title t-title" ref={heading} tabIndex={-1}>
                {group.label}
              </h2>
              <p className="sp-intro t-meta">{group.intro}</p>
            </header>
            <SettingsGroupBody
              group={group.id}
              data={props.data}
              route={route}
              open={open(group.id === 'advanced' ? 'advanced' : 'basics')}
            />
          </>
        )}
      </div>
    </div>
  );
}
