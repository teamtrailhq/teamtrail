import { TRAIL_TEXT_LIMITS } from '@teamtrail/core';
import { Disclosure } from '../../components/ui';
import { SourcesField } from '../sources';
import { AssumptionsField } from './AssumptionsField';
import { DocField } from './DocField';
import type { TrailDraft } from './useTrailDraft';

/**
 * A new trail's fields, in the order someone fills them: a name, the goal in their words (markdown, typed, pasted or
 * loaded), then everything it starts from (files and links), and behind More details the notes and assumptions.
 */
export function TrailFields({ draft }: { draft: TrailDraft }) {
  const f = draft.fields;
  return (
    <div className="trail-fields">
      <label className="new-trail-title">
        <span className="new-trail-label">Name</span>
        <input value={f.title} onChange={(e) => f.setTitle(e.target.value)} placeholder="Order export" autoFocus />
      </label>
      <DocField
        className="doc-destination"
        label="Goal"
        hint="Markdown. What is true when this trail is done; its first sentence is the trail's one-line summary."
        value={f.dest}
        onChange={f.setDest}
        max={TRAIL_TEXT_LIMITS.destination}
        placeholder="Shop owners can export their orders as CSV from the Orders page…"
      />
      <SourcesField {...draft.sources} />
      <Disclosure label="More details: notes and assumptions" hideLabel="Hide notes and assumptions">
        <DocField
          className="doc-notes"
          label="Notes"
          hint="A spec, a design doc, constraints: markdown, typed or loaded."
          value={f.notes}
          onChange={f.setNotes}
          max={TRAIL_TEXT_LIMITS.notes}
        />
        <AssumptionsField value={f.assumptions} onChange={f.setAssumptions} />
      </Disclosure>
    </div>
  );
}
