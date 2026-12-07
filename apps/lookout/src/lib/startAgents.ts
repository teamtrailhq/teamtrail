import { PREFS_KEY } from '@teamtrail/core';

const KEY = `${PREFS_KEY}:start-agents`;

/** Agents at once when nothing was picked: enough that ready tickets don't wait for one agent. */
export const DEFAULT_AGENTS = 3;

/** How many agents this browser last picked to run at once for Start the trail. */
export function startAgents(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 1 ? n : DEFAULT_AGENTS;
  } catch {
    return DEFAULT_AGENTS;
  }
}

export function setStartAgents(n: number) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    // storage off: the pick lasts this page
  }
}
