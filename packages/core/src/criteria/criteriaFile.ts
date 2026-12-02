import { oneLine } from '../model/safeText';
import { isCriterionKind, type Criterion, type TicketCriteria } from './criteria';
import { flowStepLine, parseFlowLine } from './flowLine';

/**
 * `criteria/<mapId>.md`: one `##` section per ticket, `## #12 · Build changelog search (id 12) · confirmed`, then one
 * line per criterion: `- AC-1 (unit) Search matches release titles` or `- AC-2 (business-rule, K-3) …`, and under a
 * criterion with a user flow its steps, `  > goto "/changelog"` (criteria/flowLine.ts).
 */
export function serializeCriteria(title: string, tickets: TicketCriteria[]) {
  const parts = tickets
    .filter((t) => t.criteria.length)
    .map(
      (t) =>
        `## ${oneLine(t.ticketKey)} (id ${oneLine(t.ticketId)})${t.confirmed ? ' · confirmed' : ''}\n\n` +
        t.criteria.map(criterionBlock).join('\n'),
    );
  return `# Acceptance criteria: ${title}\n\n${parts.join('\n\n')}\n`;
}

/**
 * One criterion, on one line whatever its text holds: a line break in it could otherwise start another ticket's
 * section, "· confirmed" included. A source that isn't a plain id is left out rather than written.
 */
function criterionLine(c: Criterion) {
  const source = c.source && /^[\w-]+$/.test(c.source) ? `, ${c.source}` : '';
  return `- ${c.id} (${c.kind}${source}) ${oneLine(c.text)}`;
}

/** A criterion and its flow, one `  > step` line each under it. */
const criterionBlock = (c: Criterion) =>
  [criterionLine(c), ...(c.flow ?? []).map((s) => `  > ${flowStepLine(s)}`)].join('\n');

const LINE = /^-\s+(AC-\d+)\s+\(([\w-]+)(?:,\s*([\w-]+))?\)\s+(.+)$/;
const HEAD = /^(.*?)\s+\(id ([^)]+)\)(\s+·\s+confirmed)?\s*$/;

/** A `>` line belongs to the criterion above it; one with no criterion, or that doesn't read as a step, is skipped. */
function addStep(c: Criterion | undefined, line: string) {
  const step = c && parseFlowLine(line);
  if (c && step) c.flow = [...(c.flow ?? []), step];
}

export function parseCriteria(md: string): TicketCriteria[] {
  const out: TicketCriteria[] = [];
  for (const part of md.split(/^##\s+/m).slice(1)) {
    const nl = part.indexOf('\n');
    const head = HEAD.exec(part.slice(0, nl === -1 ? undefined : nl).trim());
    if (!head) continue;
    const criteria: Criterion[] = [];
    for (const line of (nl === -1 ? '' : part.slice(nl + 1)).split('\n')) {
      if (line.trim().startsWith('>')) {
        addStep(criteria.at(-1), line.trim().slice(1));
        continue;
      }
      const m = LINE.exec(line.trim());
      if (!m || !isCriterionKind(m[2])) continue;
      criteria.push({ id: m[1], kind: m[2], text: m[4].trim(), ...(m[3] ? { source: m[3] } : {}) });
    }
    out.push({ ticketKey: head[1], ticketId: head[2], criteria, ...(head[3] ? { confirmed: true } : {}) });
  }
  return out;
}
