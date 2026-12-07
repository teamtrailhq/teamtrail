import type { BriefRisk } from '@teamtrail/core';
import { Button } from '../../components/ui';
import type { OpenDecision } from './openDecisions';

const SHOWN = 3;

/** The risks nothing covers, by id: "2 risks have no criterion or rule: RK-2, RK-5." */
function risksLine(risks: BriefRisk[]) {
  const ids = risks.map((r) => r.id).join(', ');
  const one = risks.length === 1;
  const count = one ? '1 risk has' : `${risks.length} risks have`;
  const them = one ? 'it' : 'them';
  return `${count} no criterion or rule: ${ids}. Accept ${them} in the brief, or ask the agent to cover ${them}.`;
}

/**
 * Shown when the trail lead accepts the brief or approves the plan while decisions are still open, or (approving the
 * plan) risks of the brief nothing covers: which, and why settling them first helps. Answer first opens the first open
 * decision; the other button goes ahead anyway.
 */
export function DecisionsOpenAsk(props: {
  decisions: OpenDecision[];
  /** The brief's risks no criterion or rule covers and nobody accepted. */
  risks?: BriefRisk[];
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
      {decisions.length > 0 && (
        <p className="t-body">
          {count} still open: {named.join(', ')}
          {more > 0 ? ` and ${more} more` : ''}. Answering first lets the agent fold your answers into the plan.
        </p>
      )}
      {!!props.risks?.length && <p className="t-body">{risksLine(props.risks)}</p>}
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
