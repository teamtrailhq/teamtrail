import { AdvancedGroup } from './AdvancedGroup';
import { AlertsGroup } from './AlertsGroup';
import { BasicsGroup } from './BasicsGroup';
import { ProjectGroup } from './ProjectGroup';
import { ProjectsSection } from './ProjectsSection';
import { SettingsSlot } from './SettingsSlot';
import { TrailGroup } from './TrailGroup';
import type { SettingsData, SettingsGroupId, SettingsRoute, SettingsSectionId } from './types';
import { YouGroup } from './YouGroup';

/** The sections of one Settings group, each rendered by its existing component. */
export function SettingsGroupBody(props: {
  group: SettingsGroupId;
  data: SettingsData;
  route: SettingsRoute;
  /** Opens a section on its own, from Basics or Advanced. */
  open: (section: SettingsSectionId) => void;
}) {
  const { data, route } = props;
  switch (props.group) {
    case 'basics':
      return <BasicsGroup data={data} open={props.open} />;
    case 'advanced':
      return <AdvancedGroup open={props.open} />;
    case 'trail':
      return <TrailGroup data={data} />;
    case 'project':
      return <ProjectGroup data={data} route={route} />;
    case 'alerts':
      return <AlertsGroup data={data} route={route} />;
    case 'you':
      return <YouGroup data={data} />;
    case 'projects':
      return (
        <SettingsSlot id="projects" storage="machine">
          <ProjectsSection />
        </SettingsSlot>
      );
    default: {
      const never: never = props.group;
      return never;
    }
  }
}
