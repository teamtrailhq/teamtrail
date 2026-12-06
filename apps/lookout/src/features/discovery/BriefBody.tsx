import {
  BRIEF_SECTION_LABEL,
  type BriefQuestion,
  type BriefSections,
  briefQuestions,
  type DiscoveryBrief,
} from '@teamtrail/core';
import { Clamp, Empty, MetaLine } from '../../components/ui';
import { BriefFold } from './BriefFold';
import { BriefQuestions } from './BriefQuestions';

/** The long sections, folded under their first sentence (BriefFold), after what the trail lead decides on. */
const FOLDED = ['productContext', 'existing', 'conventions', 'dataModel', 'api', 'risks'] as const;

/**
 * A discovery brief as the trail lead reviews it (the review dialog and the plan to approve), at a glance first: the
 * summary cut to a few lines, the open questions with where each stands, the assumptions; then every other section
 * folded under its first sentence. Without `questions` (nothing linked yet) the open questions read as not taken up.
 */
export function BriefBody(props: {
  brief: DiscoveryBrief;
  questions?: BriefQuestion[];
  onOpenTicket?: (ticketId: string) => void;
}) {
  const { brief: b } = props;
  const s = b.sections;
  const filled = FOLDED.filter((k) => s[k].trim());
  const empty = (['summary', ...FOLDED] as (keyof BriefSections)[]).filter((k) => !(s[k] as string).trim());
  return (
    <div className="brief-body">
      {s.summary.trim() && (
        <section>
          <h3 className="mono-label">{BRIEF_SECTION_LABEL.summary}</h3>
          <Clamp text={s.summary} markdown />
        </section>
      )}
      <BriefQuestions
        questions={props.questions ?? briefQuestions(s.openQuestions, [], [])}
        onOpen={props.onOpenTicket}
      />
      <section>
        <h3 className="mono-label">{BRIEF_SECTION_LABEL.assumptions}</h3>
        {s.assumptions.length ? (
          <ul className="item-list">
            {s.assumptions.map((a) => (
              <li key={a.id}>
                <span className="item-text">{a.text}</span>
                <MetaLine parts={[{ text: a.id, code: true }]} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty>None listed</Empty>
        )}
      </section>
      {filled.map((k) => (
        <BriefFold key={k} section={k} text={s[k]} mapId={b.mapId} />
      ))}
      {empty.length > 0 && (
        <p className="t-meta brief-empty">
          Nothing noted on {empty.map((k) => BRIEF_SECTION_LABEL[k].toLowerCase()).join(', ')}.
        </p>
      )}
      {b.note && (
        <section>
          <h3 className="mono-label">Your last request</h3>
          <p>{b.note}</p>
        </section>
      )}
    </div>
  );
}
