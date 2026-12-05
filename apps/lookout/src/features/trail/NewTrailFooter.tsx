import { Button } from '../../components/ui';
import { CreatedNote } from './CreatedNote';
import type { MadeTrail } from './useCreateTrail';

/** New trail's footer, always in view: the trail just made and how to start it, what went wrong, Close / Create. */
export function NewTrailFooter(props: {
  made?: MadeTrail;
  error?: string;
  busy: boolean;
  /** Create is off: busy, the name or goal empty, or a field past its limit. */
  disabled: boolean;
  onCreate: () => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { made } = props;
  return (
    <footer className="new-trail-foot">
      {made && <CreatedNote made={made} onStarted={props.onClose} onClose={props.onClose} onRetry={props.onRetry} />}
      {props.error && (
        <p className="vf-err" role="alert">
          {props.error}
        </p>
      )}
      <div className="new-trail-buttons">
        <Button variant={made ? 'primary' : 'ghost'} onClick={props.onClose}>
          {made ? 'Go to the trail' : 'Close'}
        </Button>
        {!made && (
          <Button variant="primary" disabled={props.disabled} onClick={props.onCreate}>
            {props.busy ? 'Creating…' : 'Create trail'}
          </Button>
        )}
      </div>
    </footer>
  );
}
