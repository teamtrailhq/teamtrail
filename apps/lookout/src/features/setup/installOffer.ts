import type { ReadinessFinding, ReadinessView } from '@teamtrail/core';
import { apiBase } from '../../lib/apiBase';

/** The setup steps readiness offers now (frozen installs for checks on main), with the checks approval they apply over. */
export interface InstallOffer {
  base: string;
  findings: ReadinessFinding[];
}

/** Reads readiness afresh, once checks are saved: the install steps it offers, or undefined when there are none. */
export async function loadInstallOffer(): Promise<InstallOffer | undefined> {
  const r = await fetch(`${apiBase()}/repo/readiness?fresh=1`).catch(() => undefined);
  if (!r?.ok) return undefined;
  const view = (await r.json()) as ReadinessView;
  const findings = view.readiness.findings.filter((f) => f.fix?.kind === 'add-setup' && f.fixHash);
  return findings.length ? { base: view.readiness.base, findings } : undefined;
}

/** Adds the offered steps as shown (`POST /repo/readiness/fix`, each bound to the hash of its fix); why not, if refused. */
export async function addInstallSteps(offer: InstallOffer): Promise<string | undefined> {
  const fixes = offer.findings.map((f) => ({ id: f.id, hash: f.fixHash! }));
  const res = await fetch(`${apiBase()}/repo/readiness/fix`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fixes, base: offer.base, acknowledged: false }),
  }).catch(() => undefined);
  if (res?.ok) return undefined;
  const body = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
  return body?.error ?? "The server didn't answer.";
}
