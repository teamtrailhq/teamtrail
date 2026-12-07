import { describe, expect, it } from 'vitest';
import { briefRisks, riskItems } from '../src/discovery/briefRisks';
import type { Ticket } from '../src/model/types';

function ticket(id: string, patch: Partial<Ticket> = {}): Ticket {
  return {
    id,
    key: `#${id}`,
    title: `Ticket ${id}`,
    type: 'execute',
    body: '',
    state: 'open',
    blockedBy: [],
    comments: [],
    createdAt: 0,
    updatedAt: 0,
    ...patch,
  };
}

const SECTION = [
  '- Permission leak: a wrong gate exports every client.',
  '  Needs per-role tests.',
  '- Formula injection in CSVs.',
  '- Retries duplicate the file.',
  '- Regressions in `apps/api/src/jobs/` touch every job.',
].join('\n');

const criteria = (ticketId: string, ids: string[]) => ({
  ticketId,
  ticketKey: `#${ticketId}`,
  criteria: ids.map((id) => ({ id, text: id, kind: 'unit' as const })),
});

describe("a brief's risks", () => {
  it('reads one risk per list item, a continued line joined to it, and plain text as one risk', () => {
    expect(riskItems(SECTION)).toEqual([
      'Permission leak: a wrong gate exports every client. Needs per-role tests.',
      'Formula injection in CSVs.',
      'Retries duplicate the file.',
      'Regressions in `apps/api/src/jobs/` touch every job.',
    ]);
    expect(riskItems('Nothing listed, just a note.')).toEqual(['Nothing listed, just a note.']);
    expect(riskItems('  ')).toEqual([]);
  });

  it('says what covers each: a criterion, an approved rule, the trail lead, or nothing yet', () => {
    const [leak, formula, retries, jobs] = riskItems(SECTION);
    const risks = briefRisks({
      section: SECTION,
      links: [
        { risk: leak, ticketId: '7', criterion: 'AC-2' },
        // a ticket ruled out covers nothing, nor a criterion its ticket no longer has
        { risk: formula, ticketId: '8', criterion: 'AC-1' },
        { risk: retries, ticketId: '7', criterion: 'AC-9' },
      ],
      tickets: [ticket('7'), ticket('8', { state: 'closed', closeReason: 'not_planned' })],
      criteria: [criteria('7', ['AC-1', 'AC-2']), criteria('8', ['AC-1'])],
      rules: [{ id: 'R-1', why: jobs }],
      accepted: [{ risk: formula, reason: 'Exports are opened by owners only', at: 5 }],
    });
    expect(risks.map((r) => [r.id, r.state])).toEqual([
      ['RK-1', 'covered'],
      ['RK-2', 'accepted'],
      ['RK-3', 'not-covered'],
      ['RK-4', 'covered'],
    ]);
    expect(risks[0].criteria).toEqual([{ ticketId: '7', key: '#7', title: 'Ticket 7', criterion: 'AC-2' }]);
    expect(risks[1].accepted).toEqual({ reason: 'Exports are opened by owners only', at: 5 });
    expect(risks[3].rules).toEqual(['R-1']);
  });
});
