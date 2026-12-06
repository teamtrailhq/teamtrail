import { type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { OnlySection, type SavedMark, SlotContext } from './slotContext';
import type { SettingsSectionId, SettingsStorage } from './types';

/**
 * One section on a Settings group page, with an anchor for deep links. It tells the section inside which one it is
 * and where its setting lives, both shown on the section card's label line, and keeps the section's last save. While one section is shown on its own, the others render nothing.
 */
export function SettingsSlot(props: { id: SettingsSectionId; storage?: SettingsStorage; children: ReactNode }) {
  const [saved, setSaved] = useState<SavedMark>();
  const mark = useCallback(
    (journaled: boolean, undo?: () => void) => setSaved({ at: Date.now(), journaled, undo }),
    [],
  );
  const value = useMemo(
    () => ({ id: props.id, storage: props.storage, saved, mark, nested: false }),
    [props.id, props.storage, saved, mark],
  );
  const only = useContext(OnlySection);
  if (only && only !== props.id) return null;
  return (
    <div className="sp-slot" id={`settings-${props.id}`}>
      <SlotContext.Provider value={value}>{props.children}</SlotContext.Provider>
    </div>
  );
}
