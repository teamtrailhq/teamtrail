import type { SettingsSectionId } from './types';
import type { UnderWayKind } from './underWayLine';

/** When a change to a section takes effect: a short tag for its row, and one line for its page. */
export interface SectionScope {
  tag: string;
  line: string;
  /** How a change reaches tickets in progress, for the note after a save (UnderWayNote); unset: it doesn't. */
  underWay?: UnderWayKind;
}

const NOW = { tag: 'Applies now', line: 'A change counts at once, for work agents are doing now too.' };
const FINISHED: SectionScope = {
  tag: 'Next finished ticket',
  line: 'A change counts for the next ticket that finishes, including work agents are doing now.',
  underWay: 'finish',
};
const CLAIMED: SectionScope = {
  tag: 'Next ticket claimed',
  line: 'A change counts from the next ticket an agent claims. Work already under way keeps what it started with.',
  underWay: 'claim',
};
const YOU = { tag: 'Only you', line: 'Only for you: agents and other people never see it.' };

/**
 * When each section's change takes effect, as the code applies it: checks, gates and diff rules are read when a
 * ticket finishes; worktrees and model matching when one is claimed; a trail's guides are told to the agent at work;
 * the tracker moves every trail; the default verification level is for new trails (Verification says so).
 */
export const SECTION_SCOPE: Partial<Record<SettingsSectionId, SectionScope>> = {
  mode: { tag: 'This trail', line: 'A change counts at once, for this trail only.' },
  verification: {
    tag: 'Next finished ticket',
    line: 'A change to the checks counts for the next ticket that finishes, including work under way. The default level is for new trails: this trail keeps its own.',
    underWay: 'finish',
  },
  gates: FINISHED,
  rules: FINISHED,
  models: CLAIMED,
  'trail-guides': {
    tag: 'This trail',
    line: 'A change counts at once: an agent at work is told of a guide added or removed.',
    underWay: 'told',
  },
  approvals: NOW,
  readiness: NOW,
  tracker: { tag: 'All trails', line: 'Changing it moves where every trail and ticket of this project is kept.' },
  workspaces: CLAIMED,
  'check-variables': { tag: 'Next check run', line: 'A change counts from the next time checks run.' },
  proof: NOW,
  'remote-agents': NOW,
  policy: NOW,
  guides: CLAIMED,
  attention: NOW,
  slack: NOW,
  'trip-report': { tag: 'Only you', line: 'Shown the next time you come back.' },
  hands: YOU,
  appearance: YOU,
  transcript: YOU,
  devices: NOW,
  projects: NOW,
};
