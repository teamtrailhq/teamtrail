import { Button } from '../../components/ui';
import type { SourceDraft } from './sourceDraft';
import { sourceLabel } from './sourceLabel';

/** One source: its kind, name and size or host, Remove; while it is sent, Adding…, and why it wasn't kept. */
export function SourceRow({ draft, onRemove }: { draft: SourceDraft; onRemove?: () => void }) {
  const l = sourceLabel(draft);
  return (
    <li className="src-row">
      <span className="src-tag">{l.tag}</span>
      <span className="src-name">
        <span className="t-body src-title">{l.name}</span>
        {draft.error ? (
          <span className="vf-err">{draft.error}</span>
        ) : (
          <span className="t-meta">{draft.busy ? 'Adding…' : l.meta}</span>
        )}
      </span>
      {onRemove && !draft.busy && (
        <Button variant="ghost" size="sm" aria-label={`Remove ${l.name}`} onClick={onRemove}>
          Remove
        </Button>
      )}
    </li>
  );
}
