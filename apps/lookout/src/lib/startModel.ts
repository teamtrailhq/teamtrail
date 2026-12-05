import { PREFS_KEY } from '@teamtrail/core';

const KEY = `${PREFS_KEY}:start-model`;

/** The model this browser last picked for Start the trail; '' for Claude Code's own default. */
export function startModel(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStartModel(model: string) {
  try {
    if (model) localStorage.setItem(KEY, model);
    else localStorage.removeItem(KEY);
  } catch {
    // storage off: the pick lasts this page
  }
}
