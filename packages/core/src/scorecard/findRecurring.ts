import { pathCovered } from '../evidence/pathCovered';
import type { DiffRule } from '../model/diffRule';
import type { RecurringFeedback } from '../model/recurring';
import type { VerificationAttempt, VerificationVerdict } from '../model/verification';

/** How many tickets sent back in one folder make it a pattern. */
export const RECURRING_MIN_TICKETS = 3;
/** Only verdicts this recent count: an old pattern may be fixed already. */
export const RECURRING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_AREAS = 5;
const MAX_FINDINGS = 3;
const PLAIN_PATH = /^[\w./@+-]+$/;

export interface RecurringTicket {
  mapId: string;
  ticketId: string;
  ticketKey: string;
  attempts: VerificationAttempt[];
  verdicts: VerificationVerdict[];
}

const filesOf = (a: VerificationAttempt | undefined) => a?.git?.changed.map((c) => c.path) ?? a?.declaredPaths ?? [];
const areaOf = (file: string) => (file.lastIndexOf('/') > 0 ? `${file.slice(0, file.lastIndexOf('/'))}/**` : file);
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 140);

/** Whether an approved rule's `when` covers the file: then a rule already speaks there. */
const ruled = (rules: DiffRule[], file: string) => rules.some((r) => r.when.some((g) => pathCovered(g, file)));

interface Hit {
  ticket: RecurringTicket;
  verdict: VerificationVerdict;
  files: string[];
}

/** The files one FAIL is about: its findings' paths, else what the attempt it judged changed. */
function hitFiles(ticket: RecurringTicket, verdict: VerificationVerdict) {
  const named = verdict.findings.map((f) => f.path).filter((p): p is string => !!p);
  const files = named.length ? named : filesOf(ticket.attempts.find((a) => a.id === verdict.attemptId));
  return files.filter((f) => PLAIN_PATH.test(f) && !f.split('/').includes('..'));
}

function toFeedback(area: string, hits: Hit[]): RecurringFeedback {
  const byAge = [...hits].sort((a, b) => a.verdict.at - b.verdict.at || (a.verdict.id < b.verdict.id ? -1 : 1));
  const tickets = new Map(byAge.map((h) => [`${h.ticket.mapId}/${h.ticket.ticketId}`, h.ticket]));
  const latest = byAge[byAge.length - 1].verdict;
  const said = byAge
    .reverse()
    .map((h) => oneLine(h.verdict.findings[0]?.text ?? h.verdict.summary))
    .filter((t, i, all) => t && all.indexOf(t) === i);
  return {
    area,
    tickets: [...tickets.values()].map(({ mapId, ticketId, ticketKey }) => ({ mapId, ticketId, ticketKey })),
    latest: { id: latest.id, at: latest.at },
    findings: said.slice(0, MAX_FINDINGS),
  };
}

/**
 * Folders where review sent work back on at least three tickets in the last 30 days, and no approved diff rule
 * covers any file the reviews were about. Pure and deterministic: most tickets first, then by folder.
 */
export function findRecurring(o: { tickets: RecurringTicket[]; rules: DiffRule[]; now: number }): RecurringFeedback[] {
  const byArea = new Map<string, Hit[]>();
  for (const ticket of o.tickets) {
    for (const verdict of ticket.verdicts) {
      if (verdict.verdict !== 'FAIL' || o.now - verdict.at > RECURRING_WINDOW_MS) continue;
      const files = hitFiles(ticket, verdict);
      for (const area of new Set(files.map(areaOf))) {
        const hits = byArea.get(area) ?? [];
        hits.push({ ticket, verdict, files: files.filter((f) => areaOf(f) === area) });
        byArea.set(area, hits);
      }
    }
  }
  const covered = (hits: Hit[]) => hits.some((h) => h.files.some((f) => ruled(o.rules, f)));
  return [...byArea]
    .map(([area, hits]) => ({
      area,
      hits,
      count: new Set(hits.map((h) => `${h.ticket.mapId}/${h.ticket.ticketId}`)).size,
    }))
    .filter((a) => a.count >= RECURRING_MIN_TICKETS && !covered(a.hits))
    .sort((a, b) => b.count - a.count || (a.area < b.area ? -1 : 1))
    .slice(0, MAX_AREAS)
    .map((a) => toFeedback(a.area, a.hits));
}
