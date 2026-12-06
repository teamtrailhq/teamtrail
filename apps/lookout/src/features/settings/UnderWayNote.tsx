import { Fragment, useContext, useState } from 'react';
import { Button } from '../../components/ui';
import { SECTION_SCOPE } from './sectionScope';
import type { SavedMark } from './slotContext';
import type { SettingsSectionId } from './types';
import { underWayLine } from './underWayLine';
import { WorkContext } from './workContext';
import { workContextTickets } from './workContextTickets';

const SHOWN = 3;

/**
 * After a save in a section whose change reaches work under way: the tickets agents are on now (each opens it), what
 * the change means for them, and Undo where the section offers one. Nothing when no work is under way and there is
 * nothing to undo. Keyed by the save, so a new save starts it afresh.
 */
export function UnderWayNote({ id, saved }: { id: SettingsSectionId; saved: SavedMark }) {
  const work = useContext(WorkContext);
  const [undone, setUndone] = useState(false);
  const kind = SECTION_SCOPE[id]?.underWay;
  if (!kind) return null;
  const tickets = workContextTickets(work, kind);
  const undo = undone ? undefined : saved.undo;
  if (!tickets.length && !undo) return null;
  const more = tickets.length - SHOWN;
  return (
    <p className="set-underway t-body">
      {tickets.length > 0 && <span>In progress: </span>}
      {tickets.slice(0, SHOWN).map((t, i) => (
        <Fragment key={`${t.mapId}/${t.ticketId}`}>
          {i > 0 && ', '}
          <button
            className="set-underway-key t-code"
            title={t.title}
            onClick={() => work.onOpenTicket?.(t.mapId, t.ticketId)}
          >
            {t.key}
          </button>
        </Fragment>
      ))}
      {more > 0 && ` and ${more} more`}
      {tickets.length > 0 && `. ${underWayLine(kind, tickets.length)}`}
      {undo && (
        <Button size="sm" variant="ghost" onClick={() => (setUndone(true), undo())}>
          Undo
        </Button>
      )}
    </p>
  );
}
