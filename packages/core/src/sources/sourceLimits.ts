/**
 * What sources may hold: at most 30 in a trail, a file up to 25 MB, 150 MB in a trail and 1 GB across a project's
 * trails, a link up to 2,000 characters.
 */
export const SOURCE_LIMITS = {
  count: 30,
  fileBytes: 25 * 1024 * 1024,
  trailBytes: 150 * 1024 * 1024,
  projectBytes: 1024 * 1024 * 1024,
  urlChars: 2000,
  nameChars: 160,
} as const;
