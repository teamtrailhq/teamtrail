import { Button } from '../../components/ui';
import type { OpenDecision } from './openDecisions';

const SHOWN = 3;

/**
 * Shown when the trail lead accepts the brief or approves the plan while decisions are still open: which, and why
 * answering first helps. Answer first opens the first of them; the other button goes ahead anyway.
 */
export function DecisionsOpenAsk(props: {
  decisions: OpenDecision[];
  anyway: string;
  onAnyway: () => void;
  onAnswer?: (ticketId: string) => void;
  onBack: () => void;
}) {
  const { decisions } = props;
  const named = decisions.slice(0, SHOWN).map((d) => `${d.key} ${d.title}`);
  const more = decisions.length - named.length;
  const count = decisions.length === 1 ? '1 decision is' : `${decisions.length} decisions are`;
  // a question no ticket takes up has nothing to open: Answer first goes to the first that does
  const first = decisions.find((d) => d.id);
  return (
    <div className="decisions-open" role="alert">
      <p className="t-body">
        {count} still open: {named.join(', ')}
        {more > 0 ? ` and ${more} more` : ''}. Answering first lets the agent fold your answers into the plan.
      </p>
      <div className="actions">
        <Button variant="ghost" onClick={props.onBack}>
          Back
        </Button>
        <Button onClick={props.onAnyway}>{props.anyway}</Button>
        {props.onAnswer && first && (
          <Button variant="primary" onClick={() => props.onAnswer?.(first.id)}>
            Answer first
          </Button>
        )}
      </div>
    </div>
  );
}
