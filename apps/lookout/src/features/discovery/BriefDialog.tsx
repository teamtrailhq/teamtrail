import type { BriefQuestion, DiscoveryBrief } from '@teamtrail/core';
import { type ReactNode, useEffect, useState } from 'react';
import { Button, ChangedNotice, Field, Panel } from '../../components/ui';
import { useNow } from '../../hooks/useNow';
import { ago } from '../../lib';
import { BriefBody } from './BriefBody';
import { DecisionsOpenAsk } from './DecisionsOpenAsk';
import type { OpenDecision } from './openDecisions';

/**
 * Review a discovery brief: every section, then Accept or Request changes (with a note the agent gets). A draft says
 * only that it's being written: its empty sections would read as an agent that found nothing.
 */
export function BriefDialog(props: {
  brief: DiscoveryBrief;
  error?: string;
  /** The brief changed since the dialog opened: Accept waits for "Review again". */
  changed?: boolean;
  onReviewAgain?: () => void;
  /** The plan under the brief: every ticket's criteria, approved with it in one step (PlanApproval). */
  plan?: ReactNode;
  /** The plan is approved from `plan`: accepting the brief alone becomes the secondary choice. */
  planOffered?: boolean;
  /** The trail's decisions still open: Accept warns first (DecisionsOpenAsk), never blocks. */
  decisions?: OpenDecision[];
  /** Where each open question of the brief stands (briefQuestionsOf). */
  questions?: BriefQuestion[];
  onAnswer?: (ticketId: string) => void;
  onAccept: () => void;
  onRequestChanges: (note: string) => void;
  onClose: () => void;
}) {
  const { brief: b } = props;
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [warn, setWarn] = useState(false);
  const decisions = props.decisions ?? [];
  const accept = () => (decisions.length && !warn ? setWarn(true) : props.onAccept());
  const now = useNow(30_000);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [props]);
  return (
    <div className="scrim" onClick={props.onClose}>
      <Panel as="div" className="dialog brief-dialog" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2 className="t-heading caps">Discovery brief</h2>
          <span className="t-meta">{statusLine(b, now)}</span>
        </header>
        {b.status === 'draft' ? (
          <p className="t-body brief-pending">
            The agent is still mapping the existing system. Once it submits the brief, you review it here.
          </p>
        ) : (
          <BriefBody brief={b} questions={props.questions} onOpenTicket={props.onAnswer} />
        )}
        {props.plan}
        {asking && (
          <Field label="What should change?">
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </Field>
        )}
        {props.changed && props.onReviewAgain && <ChangedNotice what="The brief" onReviewAgain={props.onReviewAgain} />}
        {props.error && <p className="urgent-text">{props.error}</p>}
        {warn && (
          <DecisionsOpenAsk
            decisions={decisions}
            anyway="Accept anyway"
            onAnyway={props.onAccept}
            onAnswer={props.onAnswer}
            onBack={() => setWarn(false)}
          />
        )}
        <div className="actions">
          {b.status === 'submitted' && !asking && !warn && (
            <>
              <Button onClick={() => setAsking(true)}>Request changes</Button>
              <Button variant={props.planOffered ? 'default' : 'primary'} disabled={props.changed} onClick={accept}>
                {props.planOffered ? 'Accept the brief only' : 'Accept brief'}
              </Button>
            </>
          )}
          {asking && (
            <>
              <Button variant="ghost" onClick={() => setAsking(false)}>
                Back
              </Button>
              <Button variant="primary" disabled={!note.trim()} onClick={() => props.onRequestChanges(note.trim())}>
                Send to the agent
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={props.onClose}>
            Close
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/** "submitted · by claude-01 · 5m ago", or "Being written" for a draft, whose sections aren't shown until it's in. */
function statusLine(b: DiscoveryBrief, now: number) {
  if (b.status === 'draft') return 'Being written';
  const parts = [b.status.replace('-', ' ')];
  if (b.author) parts.push(`by ${b.author}`);
  if (b.submittedAt) parts.push(`${ago(now - b.submittedAt)} ago`);
  return parts.join(' · ');
}
