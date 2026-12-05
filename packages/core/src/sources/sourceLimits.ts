/** What a trail's sources may hold: at most 30 of them, a file up to 25 MB, 150 MB in all, a link up to 2,000 characters. */
export const SOURCE_LIMITS = {
  count: 30,
  fileBytes: 25 * 1024 * 1024,
  trailBytes: 150 * 1024 * 1024,
  urlChars: 2000,
  nameChars: 160,
} as const;
