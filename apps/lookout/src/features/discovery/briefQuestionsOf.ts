import {
  type BriefQuestion,
  briefQuestions,
  type DiscoveryBrief,
  type MapSnapshot,
  type QuestionLink,
} from '@teamtrail/core';

/** Where each of the brief's open questions stands on this trail, or none without a brief. */
export function briefQuestionsOf(
  brief: DiscoveryBrief | null | undefined,
  links: QuestionLink[],
  snap: MapSnapshot | undefined,
): BriefQuestion[] {
  if (!brief) return [];
  return briefQuestions(brief.sections.openQuestions, links, snap?.tickets ?? []);
}
