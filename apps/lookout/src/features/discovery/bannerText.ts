import type { DiscoveryBrief } from '@teamtrail/core';

const TEXT: Record<DiscoveryBrief['status'], [string, string]> = {
  draft: ['Discovery in progress', 'An agent maps the existing system before anything is built.'],
  submitted: ['Discovery brief ready for your review', 'Implementation starts once you accept it.'],
  'changes-requested': ['You asked for changes', 'Waiting for the revised discovery brief.'],
  accepted: ['Discovery brief accepted', ''],
};

/** While discovery waits with no agent on the trail: say so, with the command that starts one. */
const WAITING: [string, string] = ['Waiting for an agent', 'Start one in this repo’s folder:'];

/** Who revises a brief the trail lead asked changes to, or that nobody is there to. */
function reviser(o: { agent?: string; start?: string }): string {
  if (o.start) return 'No agent is on the trail to revise it. Start one in this repo’s folder:';
  return `${o.agent ?? 'The agent on the trail'} is told at its next step and revises it.`;
}

/**
 * The discovery banner's words: what stands and who acts next. `start` (the command that starts an agent) is set
 * only while no agent is on the trail; `agent` names the one that is. A change request quotes the trail lead's note.
 */
export function bannerText(o: { brief: DiscoveryBrief; start?: string; agent?: string }): {
  lead: string;
  rest: string;
  /** The start command shows: nobody is on the trail to act. */
  waiting: boolean;
} {
  const { brief, start } = o;
  if (brief.status === 'draft' && start) return { lead: WAITING[0], rest: WAITING[1], waiting: true };
  if (brief.status !== 'changes-requested') {
    const [lead, rest] = TEXT[brief.status];
    return { lead, rest, waiting: false };
  }
  const note = brief.note ? `“${brief.note}” ` : '';
  return { lead: TEXT['changes-requested'][0], rest: `${note}${reviser(o)}`, waiting: !!start };
}
