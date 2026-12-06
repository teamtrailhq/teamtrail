import type { BriefQuestion } from '@teamtrail/core';
import { Disclosure, Empty } from '../../components/ui';
import { QuestionRow } from './QuestionRow';

/**
 * A brief's open questions with where each stands (core briefQuestions.ts): the ones still open or not taken up by any
 * ticket first, the settled ones folded, so the list empties as the decisions are made.
 */
export function BriefQuestions(props: { questions: BriefQuestion[]; onOpen?: (ticketId: string) => void }) {
  const live = props.questions.filter((q) => q.state === 'open' || q.state === 'not-taken-up');
  const settled = props.questions.filter((q) => q.state === 'answered' || q.state === 'ruled-out');
  return (
    <section>
      <h3 className="mono-label">Open questions</h3>
      {!props.questions.length && <Empty>None</Empty>}
      {props.questions.length > 0 && !live.length && <p className="t-body">All answered.</p>}
      {live.length > 0 && (
        <ul className="item-list">
          {live.map((q) => (
            <QuestionRow key={q.id} q={q} onOpen={props.onOpen} />
          ))}
        </ul>
      )}
      {settled.length > 0 && (
        <Disclosure label={`${settled.length} answered`} hideLabel="Hide answered">
          <ul className="item-list">
            {settled.map((q) => (
              <QuestionRow key={q.id} q={q} onOpen={props.onOpen} />
            ))}
          </ul>
        </Disclosure>
      )}
    </section>
  );
}
