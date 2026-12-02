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
  {
    version: '0.70.0',
    date: '2026-11-21',
    items: [
      'A new wordmark: the logo before the name, in the Lookout, on the sign-in page and across the brand images',
    ],
  },
  {
    version: '0.69.0',
    date: '2026-11-21',
    items: ['A new logo: six block cursors around an open centre, on a transparent background, in the browser tab too'],
  },
  {
    version: '0.68.1',
    date: '2026-11-21',
    items: [],
  },
  {
    version: '0.68.0',
    date: '2026-11-21',
    items: [
      'A new look across the Lookout: the map, Needs you, the ticket bubble and its proof, Plan, Activity, the Logbook and Settings now read the same way, what needs you first',
      "Activity shows each agent's lane with its milestones instead of a raw log",
      "The Logbook lets you keep an agent's own decision or overrule it in place",
      'Settings says when a change was saved and journaled, and approvals show what changed line by line',
    ],
  },
  {
    version: '0.67.22',
    date: '2026-11-20',
    items: [
      "Teamtrail Cloud: Get started's strip says Powered by Teamtrail on its left, so it no longer reads as empty",
    ],
  },
  {
    version: '0.67.21',
    date: '2026-11-20',
    items: [
      "Teamtrail Cloud: Merge anyway works on a ticket finished with no checks set, at the pull request's head you see; if it gets new commits first, you're asked to review again",
    ],
  },
  {
    version: '0.67.20',
    date: '2026-11-20',
    items: [
      "Teamtrail Cloud: a done ticket's bubble offers Approve and merge, or Merge anyway, as its next step",
      'A ticket finished while no checks were set says so, with Set checks, instead of "no completion was submitted"',
    ],
  },
  {
    version: '0.67.19',
    date: '2026-11-20',
    items: [
      "Teamtrail Cloud: Scout's Get started keeps its own corner, so it never covers Send or a button again",
      "In Hands-off, the full ticket has Back, and Esc and your browser's Back return you where you were",
      'Starting a trail before any checks are set says so, with Set checks',
    ],
  },
  ...RECENT_RELEASES,
  ...PAST_RELEASES,
  ...NEWER_RELEASES,
  ...LATER_RELEASES,
  ...MID_RELEASES,
  ...OLDER_RELEASES,
];
