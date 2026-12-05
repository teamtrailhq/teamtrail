import { useEffect } from 'react';
import { Panel } from '../../components/ui';
import { NewTrailFooter } from './NewTrailFooter';
import { TrailFields } from './TrailFields';
import type { TrailSeed } from './trailSeed';
import { useCreateTrail } from './useCreateTrail';
import { type NewTrailInput, useTrailDraft } from './useTrailDraft';

/**
 * New trail: what it should deliver (a name and the goal), and everything it starts from: files (call transcripts,
 * PRDs, slides) and links (Linear, GitHub). Create trail charts it here with its discovery ticket and keeps the
 * sources with it; the agent that picks it up reads them all and writes the brief. Teamtrail never runs an agent
 * itself. A large editor (full screen on a phone) whose fields scroll under a footer that stays in view.
 */
export function NewTrailDialog(props: {
  /** Filled in to start with: the idea of a trail being started over. */
  seed?: TrailSeed;
  onClose: () => void;
  onCreate: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
}) {
  const { onClose } = props;
  const draft = useTrailDraft(props.seed);
  const run = useCreateTrail(draft, props.onCreate);
  // Typed text is never lost to a stray click or Escape: only Close leaves a dialog with something in it.
  const typed = !run.made && draft.typed;
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !typed && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose, typed]);
  return (
    <div className="scrim new-trail-scrim" onClick={() => !typed && onClose()}>
      <Panel as="div" className="dialog new-trail" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2 className="t-heading">{props.seed ? 'Start over' : 'What should this trail deliver?'}</h2>
          <p className="t-body dim">
            Bring what you have: the brief, specs, call notes, links. Your agent reads it all and writes a plan for you
            to approve.
          </p>
        </header>
        <div className="new-trail-body">
          <TrailFields draft={draft} />
        </div>
        <NewTrailFooter
          made={run.made}
          error={run.error}
          busy={run.busy}
          disabled={run.busy || !draft.ready}
          onCreate={run.create}
          onRetry={run.again}
          onClose={onClose}
        />
      </Panel>
    </div>
  );
}
