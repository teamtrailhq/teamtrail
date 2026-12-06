import { BRIEF_SECTION_LABEL, type BriefSections } from '@teamtrail/core';
import { Disclosure, Markdown } from '../../components/ui';
import { summaryLine } from '../../lib/markdown/summaryLine';
import { PromoteButton } from '../knowledge';

type Prose = Exclude<keyof BriefSections, 'assumptions' | 'openQuestions'>;

/**
 * One long section of a brief, folded: its label and first sentence, the rest behind Read more, as markdown. Product
 * context and conventions can be kept as knowledge from inside it.
 */
export function BriefFold(props: { section: Prose; text: string; mapId: string }) {
  const { section: k, text } = props;
  const label = BRIEF_SECTION_LABEL[k];
  return (
    <section className="brief-fold">
      <h3 className="mono-label">{label}</h3>
      <p className="t-body brief-fold-lead">{summaryLine(text, 200)}</p>
      <Disclosure label="Read more" hideLabel="Show less">
        <Markdown text={text} />
        {(k === 'conventions' || k === 'productContext') && (
          <PromoteButton
            draft={() => ({
              title: `${label}: ${summaryLine(text, 80)}`,
              body: text,
              kind: k === 'conventions' ? 'convention' : 'business-rule',
              sources: [`brief:${props.mapId}`],
            })}
          />
        )}
      </Disclosure>
    </section>
  );
}
