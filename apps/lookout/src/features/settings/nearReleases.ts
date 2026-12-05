import type { Release } from './releases';

/** Releases 0.71.0–0.73.0, kept apart so `releases.ts` stays short (0.66.22–0.70.0 in `recentReleases.ts`). Newest first. */
export const NEAR_RELEASES: Release[] = [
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
];
