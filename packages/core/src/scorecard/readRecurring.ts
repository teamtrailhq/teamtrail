import type { RecurringFeedback } from '../model/recurring';
import type { MapSnapshot } from '../model/types';
import { trustedChecks } from '../verification/checksApproval';
import { readAttempts, readVerdicts } from '../verification/evidenceStore';
import { findRecurring } from './findRecurring';

/**
 * Review feedback that keeps coming back on these trails (findRecurring.ts): every ticket's review verdicts and
 * attempts, against the diff rules in the approved verification.json. Review tickets' own evidence is left out: a
 * review's verdict is kept on the ticket it judged.
 */
export function readRecurring(root: string, snaps: MapSnapshot[], now = Date.now()): RecurringFeedback[] {
  const tickets = snaps.flatMap((s) =>
    s.tickets
      .filter((t) => t.type !== 'review')
      .map((t) => ({ mapId: s.map.id, ticketId: t.id, ticketKey: t.key, verdicts: readVerdicts(root, s.map.id, t.id) }))
      .filter((t) => t.verdicts.some((v) => v.verdict === 'FAIL'))
      .map((t) => ({ ...t, attempts: readAttempts(root, t.mapId, t.ticketId) })),
  );
  if (!tickets.length) return [];
  const rules = trustedChecks(root).config.config?.rules ?? [];
  return findRecurring({ tickets, rules, now });
}
