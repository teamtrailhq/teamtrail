/**
 * Single source for the in-app Changelog tab, newest first. The newest release's version is the product version: it
 * must equal packages/cli/package.json (a test checks). A feature PR adds a release with a minor bump and 1–4 short,
 * user-facing lines; a fix PR bumps the patch. `NEXT` only teases what's coming.
 */
import { LATER_RELEASES } from './laterReleases';
import { MID_RELEASES } from './midReleases';
import { NEAR_RELEASES } from './nearReleases';
import { NEWER_RELEASES } from './newerReleases';
import { OLDER_RELEASES } from './olderReleases';
import { PAST_RELEASES } from './pastReleases';
import { RECENT_RELEASES } from './recentReleases';

export interface Release {
  version: string;
  date: string;
  items: string[];
}

export const NEXT: { area: string; items: string[] }[] = [
  {
    area: 'Teamtrail Cloud',
    items: ['The Lookout as an app on your phone, with a nudge only for the calls that need you'],
  },
];

export const RELEASES: Release[] = [
  {
    version: '0.98.0',
    date: '2026-12-10',
    items: [
      'Have the reviewing agent run its own code review before its verdict, Claude Code’s or Codex’s, on top of your reviewer guide: Settings → Verification → Code review, off until you switch it on',
      'The review and the proof say whether it ran, and with what; an agent that can’t run it says why, and the review goes on',
      'Saving a setting in Verification no longer shows the checks editor twice',
    ],
  },
  {
    version: '0.97.4',
    date: '2026-12-08',
    items: [
      'Dropping many files at once reads them a couple at a time, so the Lookout stays quick, and Try again never adds a file twice',
      'Connect clicked in two tabs at once registers your agent without a false failure',
    ],
  },
  {
    version: '0.97.3',
    date: '2026-12-08',
    items: [
      'Large PDFs, decks and spreadsheets are read in the background: the Lookout keeps answering while they upload, and while Connect sets up your agent',
      'A source named .json or .text is kept like any other, and a removed source’s number is never given to a new one',
      'A source removed while the others upload is not sent, and one added after Create trail goes to the trail',
      'A project’s trails keep up to 1 GB of files in all',
    ],
  },
  {
    version: '0.97.2',
    date: '2026-12-08',
    items: [
      'A brief asks you to answer first only the decisions an agent actually asked you about',
      'teamtrail connect keeps every command and config to copy on one line, and goes on when a settings file can’t be read',
    ],
  },
  {
    version: '0.97.1',
    date: '2026-12-08',
    items: [
      'While a brief waits with decisions open, it says to answer them first; Approve the plan covers every ticket’s criteria, so they aren’t asked one by one',
      'teamtrail connect reads more easily: notes wrap under their row, and a settings file it can’t change says which line to fix',
    ],
  },
  {
    version: '0.97.0',
    date: '2026-12-07',
    items: [
      'Start the trail gives every ready ticket its own agent, as tickets get ready: no number to pick',
      'Without a worktree per ticket, the banner says build tickets run one at a time',
    ],
  },
  {
    version: '0.96.0',
    date: '2026-12-07',
    items: [
      'Start the trail runs up to five agents at once, each on its own ticket: pick how many beside the model',
      'More agents start only while ready tickets wait, and Stop all ends them together',
    ],
  },
  {
    version: '0.95.2',
    date: '2026-12-07',
    items: [
      'After you ask for changes to a brief, the Lookout shows your note and which agent revises it, in Hands-off too',
      'Agents on the trail hear about your change request at their next step, not only when they next claim work',
    ],
  },
  {
    version: '0.95.1',
    date: '2026-12-07',
    items: [
      'Setup saves the checks you leave ticked the first time, and starts again at the checks in a repo set up anew',
    ],
  },
  {
    version: '0.95.0',
    date: '2026-12-07',
    items: [
      "A brief's risks show what checks each: a criterion agents name, a diff rule, or your acceptance with a reason",
      'Approve the plan warns while a risk has nothing covering it, with Accept the risk… and Make it a rule… on the brief',
    ],
  },
  {
    version: '0.94.2',
    date: '2026-12-07',
    items: ['The terminal greets you with the Teamtrail logo and name instead of a big green banner'],
  },
  {
    version: '0.94.1',
    date: '2026-12-07',
    items: [
      "Setup suggests a pnpm or yarn monorepo's checks with its own package manager, and ticks each package's lint and types instead of the top's that runs them all again",
    ],
  },
  {
    version: '0.94.0',
    date: '2026-12-07',
    items: [
      "Claude Code follows the Lookout's version: starting a newer Teamtrail connects the repo's agent to it, so its tools match",
      "Setup's checks list stays one screen: a monorepo's many checks scroll in place",
    ],
  },
  {
    version: '0.93.0',
    date: '2026-12-06',
    items: [
      'Agents research a decision themselves and ask with their recommendation; an open decision no agent has taken yet no longer waits on you',
      'The brief reads at a glance: a short summary, its open questions with where each stands, the rest folded under its first line',
      "Each of the brief's open questions is taken up by a ticket and shows as answered once it closes; Accept says which nobody took up",
      'Changing checks, gates, the level, worktrees or guides mid-trail names the tickets in progress and what it means for them, with Undo',
    ],
  },
  {
    version: '0.92.1',
    date: '2026-12-06',
    items: [
      'On a Claude plan the header no longer shows dollars and tokens: nothing is billed per token',
      'A brief still being written says so, instead of showing empty sections',
      'Accepting the brief while decisions are still open says which first, with Answer first or Accept anyway',
      'The model picker beside Start the trail lines up with the buttons',
    ],
  },
  {
    version: '0.92.0',
    date: '2026-12-05',
    items: [
      'Pick the model Start the trail runs Claude Code on: its default, Opus, Sonnet or Haiku',
      'Spend says whether it is a bill: on your Claude plan, on an API key, or an estimate',
      'Setup adds the install step checks on main need, after your checks; a trail’s final checks wait for its real work',
    ],
  },
  {
    version: '0.91.1',
    date: '2026-12-05',
    items: ['Setup opens again in a repo you started over in, after deleting its .teamtrail folder'],
  },
  {
    version: '0.91.0',
    date: '2026-12-05',
    items: [
      'Start the trail runs Claude Code in the background and takes you to the map; Stop it there, no Terminal needed',
      'Start the trail waits until your checks and your agent are set up, and says which step is missing',
      'A trail made before you chose checks is verified with them once you do',
      'Going back in setup keeps the trail you made, so it is never made twice',
    ],
  },
  {
    version: '0.90.0',
    date: '2026-12-05',
    items: [
      'Start the trail from the Lookout: one click opens Terminal in your repo with Claude Code on the trail (macOS)',
    ],
  },
  {
    version: '0.89.2',
    date: '2026-12-05',
    items: [
      'Setup remembers your agent: once Claude Code or Codex is connected for the repo, its step stays ticked',
      'While no agent is on a new trail, the map says so and shows the command that starts one',
      'Setup’s buttons line up at one height',
    ],
  },
  ...NEAR_RELEASES,
  ...RECENT_RELEASES,
  ...PAST_RELEASES,
  ...NEWER_RELEASES,
  ...LATER_RELEASES,
  ...MID_RELEASES,
  ...OLDER_RELEASES,
];
