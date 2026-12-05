import { BRAND } from '@teamtrail/core';
import { DropZone } from './DropZone';
import { LinkAdd } from './LinkAdd';
import type { SourceDraft } from './sourceDraft';
import { SourceRow } from './SourceRow';

/** "3 files · 2 links". */
function countLine(drafts: SourceDraft[]) {
  const links = drafts.filter((d) => d.url ?? d.saved?.url).length;
  const files = drafts.length - links;
  const word = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  return drafts.length ? `${word(files, 'file')} · ${word(links, 'link')}` : 'Optional';
}

/**
 * What a trail starts from: files dropped or browsed, links pasted, each listed with Remove. The agent that frames
 * the trail reads them all before it writes the brief. Used before a trail exists (New trail, setup) and on one that
 * does (Plan → Sources); the caller says what adding and removing do.
 */
export function SourcesField(props: {
  drafts: SourceDraft[];
  onFiles: (files: File[]) => void;
  onLink: (url: string) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <section className="src-field" aria-label="Sources">
      <div className="src-head">
        <span className="new-trail-label">Sources</span>
        <span className="t-meta">{countLine(props.drafts)}</span>
      </div>
      <DropZone onFiles={props.onFiles} />
      <LinkAdd onAdd={props.onLink} />
      {props.drafts.length > 0 && (
        <ul className="src-list">
          {props.drafts.map((d) => (
            <SourceRow key={d.key} draft={d} onRemove={() => props.onRemove(d.key)} />
          ))}
        </ul>
      )}
      <span className="t-meta">
        Kept with the trail on the machine running {BRAND.name}, never committed. Your agent opens links with its own
        access, such as its Linear or GitHub connection.
      </span>
    </section>
  );
}
