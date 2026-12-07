import { mkdirSync } from 'node:fs';
import { machineStore } from '../machine/machineStore';
import { withFileLock } from '../machine/withFileLock';
import type { RiskAcceptance } from './briefRisks';

/*
 * The trail lead's Accept the risk on a brief's risks nothing covers, per trail, on this machine:
 *   <config dir>/projects/<project id>/risk-acceptances.json     { "<mapId>": RiskAcceptance[] }
 * The human's word, so it lives where no agent in the repo can write it. Display only: nothing waits on it.
 */
const FILE = 'risk-acceptances.json';

function readAll(root: string): Record<string, RiskAcceptance[]> {
  try {
    return machineStore(root).read<Record<string, RiskAcceptance[]>>(FILE) ?? {};
  } catch {
    return {};
  }
}

const valid = (a: unknown): a is RiskAcceptance =>
  !!a &&
  typeof (a as RiskAcceptance).risk === 'string' &&
  typeof (a as RiskAcceptance).reason === 'string' &&
  typeof (a as RiskAcceptance).at === 'number';

/** The risks of a trail's brief the trail lead accepted here (none when the store can't be read). */
export function riskAcceptances(root: string, mapId: string): RiskAcceptance[] {
  const list = readAll(root)[mapId];
  return Array.isArray(list) ? list.filter(valid) : [];
}

/** Accepts a risk with the trail lead's reason, or (with no `reason`) takes the acceptance back. */
export function setRiskAccepted(root: string, mapId: string, risk: string, reason?: string) {
  const store = machineStore(root);
  mkdirSync(store.dir, { recursive: true, mode: 0o700 });
  withFileLock(store.file(`${FILE}.lock`), () => {
    const all = readAll(root);
    const rest = (Array.isArray(all[mapId]) ? all[mapId].filter(valid) : []).filter((a) => a.risk !== risk);
    const next = reason ? [...rest, { risk, reason, at: Date.now() }] : rest;
    store.write(FILE, { ...all, [mapId]: next });
  });
}
