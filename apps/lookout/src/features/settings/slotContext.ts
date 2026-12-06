import { createContext } from 'react';
import type { SettingsSectionId, SettingsStorage } from './types';

/** When a section's last change saved, whether the route journaled it, and how to undo it where the section can. */
export type SavedMark = { at: number; journaled: boolean; undo?: () => void };

/**
 * What a Settings section knows from the slot it sits in: which section it is (for its headline), where the setting
 * lives, the last save to show and how to mark one. `nested` is set inside a section, so a sub-section keeps the
 * compact look instead of a card in a card. Outside any slot (the first run), sections keep the compact look too.
 */
export const SlotContext = createContext<{
  id?: SettingsSectionId;
  storage?: SettingsStorage;
  saved?: SavedMark;
  mark: (journaled: boolean, undo?: () => void) => void;
  nested: boolean;
}>({ mark: () => undefined, nested: false });

/** Set while one section is shown on its own (from Basics or Advanced): every other slot renders nothing. */
export const OnlySection = createContext<SettingsSectionId | undefined>(undefined);
