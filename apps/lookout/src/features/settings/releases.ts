/**
 * Single source for the in-app Changelog tab, newest first. The newest release's version is the product version: it
 * must equal packages/cli/package.json (a test checks). A feature PR adds a release with a minor bump and 1–4 short,
 * user-facing lines; a fix PR bumps the patch. `NEXT` only teases what's coming.
 */
import { LATER_RELEASES } from './laterReleases';
import { MID_RELEASES } from './midReleases';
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
  {
    version: '0.78.0',
    date: '2026-12-02',
    items: [
      'A decision in the Logbook about a folder offers Make it a rule…: the next change there gets a check or a question before review, instead of relying on someone remembering',
    ],
  },
  {
    version: '0.77.0',
    date: '2026-12-02',
    items: [
      "Trail stats → Scorecard says how much of verified work's acceptance criteria a check proved, rather than the agent's word, overall and per model, agent and guide",
    ],
  },
  {
    version: '0.76.0',
    date: '2026-12-02',
    items: [
      'When review sends work back on three tickets in the same folder, Needs you suggests a diff rule there, prefilled, so the next agent hears it before review does',
    ],
  },
  {
    version: '0.75.0',
    date: '2026-12-02',
    items: [
      'Repo readiness notes a package whose tests are checked but not its lint or type check, with its own command as the check to add in one click',
    ],
  },
  {
    version: '0.74.0',
    date: '2026-12-02',
    items: [
      'The check guard holds a pass when the work added lint or type suppressions (eslint-disable, @ts-ignore, # noqa, //nolint, #[allow] and the like): a check told to look away passed for the wrong reason',
    ],
  },
  {
    version: '0.73.0',
    date: '2026-11-22',
    items: [
      'A new repo works the same in Teamtrail Cloud: its setup ticket proposes the checks, and readiness says what Cloud can run',
      'The setup ticket finishes by itself once you approve its checks, and the trail tells you to merge the setup work first',
    ],
  },
  {
    version: '0.72.0',
    date: '2026-11-22',
    items: [
      'A new repo starts with a setup ticket: the agent sets the project up and proposes its checks, you approve them, and they check the setup work too',
      'The rest of the trail waits until checks are approved, so nothing in a new repo finishes unchecked',
    ],
  },
  {
    version: '0.71.1',
    date: '2026-11-22',
    items: ['In Teamtrail Cloud, the header shows the Teamtrail logo alone'],
  },
  {
    version: '0.71.0',
    date: '2026-11-22',
    items: [
      'Settings read faster: each section opens with one line and the points you need, the rest under Learn more',
      'The ticket bubble on the map grows with the map, so long tickets read in wider lines',
    ],
  },
  ...RECENT_RELEASES,
  ...PAST_RELEASES,
  ...NEWER_RELEASES,
  ...LATER_RELEASES,
  ...MID_RELEASES,
  ...OLDER_RELEASES,
];
