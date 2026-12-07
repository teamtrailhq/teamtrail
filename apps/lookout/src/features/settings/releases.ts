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
  {
    version: '0.89.1',
    date: '2026-12-05',
    items: [
      'Up to 50 checks per project, set in Settings, suggested by Repo readiness or proposed by a setup ticket (was 10)',
    ],
  },
  {
    version: '0.89.0',
    date: '2026-12-05',
    items: [
      'Start a trail from what you already have: drop PDFs, Word files, slides and call transcripts, or paste Linear and GitHub links, and your agent reads them all before it writes the brief',
      'Setup is three steps: what must pass, your agent, and your first trail',
      'Settings opens on Basics, and every setting says when a change takes effect',
    ],
  },
  {
    version: '0.88.0',
    date: '2026-12-04',
    items: [
      'Setup connects Claude Code or Codex with one click, and gives you one command that opens it with your first idea.',
      'Settings: the groups read as headings with a chevron, their sections smaller under them.',
    ],
  },
  {
    version: '0.87.0',
    date: '2026-12-04',
    items: ['Click any step in setup to see and change what you chose, also once it is green.'],
  },
  {
    version: '0.86.1',
    date: '2026-12-04',
    items: [
      'Setup now opens in every repo that has not been set up, also if you used Teamtrail before.',
      'Each setup step turns green with a tick once it is set up.',
    ],
  },
  {
    version: '0.86.0',
    date: '2026-12-04',
    items: [
      'Setup walks you through everything once, right after you pick a tracker: what done must pass, a branch per ticket, connecting your agent and Slack',
      'Every step can be skipped, and Settings → Project → Setup opens it again',
    ],
  },
  {
    version: '0.85.0',
    date: '2026-12-02',
    items: [
      "User flows work for remote agents too: the server's check runner (Teamtrail Cloud) walks the confirmed flows where the work is and sends back each result with its screenshot",
    ],
  },
  {
    version: '0.84.0',
    date: '2026-12-02',
    items: [
      'Settings → Verification → Run the app: say how your app starts for user flows, saved and approved in one step',
      "Repo readiness says when user flows can't be walked here: no app set, Playwright not installed, or no browser",
    ],
  },
  {
    version: '0.83.0',
    date: '2026-12-02',
    items: [
      "A new gate, User flows (Settings → This trail → Gates): it notes criteria a user can see that Teamtrail didn't walk in the running app, and in enforce holds the pass for you",
    ],
  },
  {
    version: '0.82.0',
    date: '2026-12-02',
    items: [
      "Teamtrail walks user flows: once a ticket's checks pass, it starts your app, walks each confirmed flow with your project's Playwright and keeps its own screenshot; a passing flow proves its criterion, a failing one sends the work back naming the step",
    ],
  },
  {
    version: '0.81.0',
    date: '2026-12-02',
    items: [
      'verification.json can say how to start your app for user flows (app: start, cwd, readyUrl), approved with your checks and shown in Approvals',
    ],
  },
  {
    version: '0.80.0',
    date: '2026-12-02',
    items: [
      'Acceptance criteria a user can see can carry a user flow: the steps a person takes in the running app, written before the work and confirmed with the criteria',
    ],
  },
  {
    version: '0.79.0',
    date: '2026-12-02',
    items: [
      "Agents can give a screenshot as evidence for a criterion (screenshot:<path>): it's kept with the attempt and shown in the ticket on a click, marked as the agent's word",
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
