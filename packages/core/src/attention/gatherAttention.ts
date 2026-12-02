import type { TrackerAdapter } from '../adapters/adapter';
import { legacyOutbox } from '../adapters/remote/legacyOutbox';
import { refusedWrites } from '../adapters/remote/refusedWrites';
import { reportsSettings } from '../adapters/remote/settingsLedger';
import { readAgentDocs } from '../agents/agentDocs';
import { connectedAgents } from '../agents/connectedAgents';
import { readLeases } from '../agents/leaseStore';
import { criteriaHeld } from '../criteria/criteriaHeld';
import { readDeliveryProblems } from '../delivery/deliveryStore';
import { readBrief } from '../discovery/briefStore';
import { liveSyncs } from '../evidence/liveSyncs';
import { listGuides } from '../guides/guideStore';
import { listKnowledge } from '../knowledge/knowledgeStore';
import { readMainChecks } from '../mainChecks/readMainChecks';
import { activeTrails } from '../model/activeTrails';
import type { AttentionPolicy } from '../model/attention';
import type { InstalledGuide } from '../model/guide';
import type { ReadinessHost } from '../model/readiness';
import { readinessForTrails } from '../readiness/readinessForTrails';
import { readEscapes } from '../scorecard/readEscapes';
import { readRecurring } from '../scorecard/readRecurring';
import { trackerPin, trackerTargetKey, trackerTargetLabel } from '../server/trackerPin';
import { readTrailChecks } from '../trailChecks/readTrailChecks';
import { pendingTrust } from '../trust/pendingTrust';
import { approvalItems } from '../verification/approvals';
import { readIntegrationScan } from '../workspaces/integrationStore';
import { readAttentionState } from './attentionStore';
import { readPrecedentConflicts } from './readPrecedentConflicts';
import { readViolations } from './readViolations';
import { rerouteInputs } from './rerouteInputs';
import type { AttentionInput } from './types';

/** The guide files of the project: installed ones, and a file waiting to replace a built-in. */
function guideFiles(r: InstalledGuide): InstalledGuide[] {
  if (r.origin === 'local') return [r];
  return r.override ? [r.override] : [];
}

/** Reads everything the queue is built from: the tracker, agent session docs and the local evidence. */
export async function gatherAttention(input: {
  root: string;
  adapter: TrackerAdapter;
  policy: AttentionPolicy;
  now: number;
  /** Where repo readiness is read (readiness/readinessHost.ts); default this machine's checkout, probed here. */
  readiness?: ReadinessHost;
}): Promise<AttentionInput> {
  const { root, adapter, policy, now } = input;
  const all = await adapter.listMaps();
  const allSnaps = await Promise.all(all.map((m) => adapter.loadMap(m.id)));
  // Work comes from active trails only; what waits on the human stays in the queue when its trail is archived,
  // so archiving (or a label someone added on GitHub or Linear) never hides it.
  const active = new Set(activeTrails(all).map((m) => m.id));
  const snaps = allSnaps.filter((s) => active.has(s.map.id));
  const docs = await readAgentDocs(root);
  const briefs = snaps.map((s) => readBrief(root, s.map.id)).filter((b) => b !== undefined);
  const syncs = liveSyncs({ root, snaps: allSnaps, now }).filter((s) => s.flags.length || s.pr?.state === 'open');
  return {
    snaps,
    questions: docs.flatMap((d) => d.pending),
    sessions: docs.map((d) => d.session),
    approvals: allSnaps.flatMap((s) => approvalItems(root, s)),
    syncs,
    leases: readLeases(root),
    knowledge: listKnowledge(root),
    briefs,
    criteria: snaps.flatMap((s) => criteriaHeld(root, s)),
    ...(await rerouteInputs({ root, adapter, snaps, syncs })),
    violations: await readViolations({ root, adapter, snaps, docs }),
    precedentConflicts: await readPrecedentConflicts({ root, adapter, snaps }),
    escapes: await readEscapes(root, snaps),
    recurring: readRecurring(root, snaps, now),
    integrations: integrationsOf(root),
    mainChecks: await Promise.all(snaps.map((s) => readMainChecks({ root }, s.map.id))),
    trailChecks: await Promise.all(snaps.map((s) => readTrailChecks({ root }, s))),
    guides: listGuides(root).flatMap(guideFiles),
    ...(reportsSettings(adapter)
      ? { trackerSettings: adapter.unacceptedSettings(), trackerSettingsSkipped: adapter.settingsSkipped() }
      : {}),
    agents: connectedAgents(docs),
    deliveries: readDeliveryProblems(root),
    trackerRefused: refusedWrites(root).list(),
    trust: pendingTrust(root, allSnaps),
    readiness: await readinessForTrails({ root, snaps, host: input.readiness }),
    ...oldQueue(root),
    ...trackerWaiting(root),
    policy,
    state: readAttentionState(root),
    now,
  };
}

/** Writes an earlier version queued in the repo: shown to the trail lead, never sent on their own. */
function oldQueue(root: string) {
  const { writes, targets } = legacyOutbox(root).list();
  return writes ? { legacyOutbox: { writes, targets } } : {};
}

/** The tracker trackers.json asks for when it isn't the one approved on this machine. */
function trackerWaiting(root: string) {
  const { config, pending } = trackerPin(root).read();
  if (!pending) return {};
  const trackerPending = {
    target: trackerTargetKey(pending),
    label: trackerTargetLabel(pending),
    approved: trackerTargetLabel(config),
  };
  return { trackerPending };
}

function integrationsOf(root: string) {
  const scan = readIntegrationScan(root);
  return scan.overlaps.map((o) => ({ ...o, at: scan.at }));
}
