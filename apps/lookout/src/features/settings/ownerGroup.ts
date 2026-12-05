import { SETTINGS_GROUPS } from './settingsGroups';
import type { SettingsGroupId, SettingsSectionId } from './types';

/** The group a section belongs to. */
export function ownerGroup(section: SettingsSectionId): SettingsGroupId | undefined {
  return SETTINGS_GROUPS.find((g) => g.sections.some((s) => s.id === section))?.id;
}
