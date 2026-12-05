/** The most characters a source's text keeps. */
export const MAX_SOURCE_CHARS = 2_000_000;

const BLANK = new Set([' ', '\t', '\u00a0']);

/** Control characters but tabs: line ends are gone by now, since the text is split into lines. */
const dropControls = (line: string) =>
  [...line].filter((ch) => ch === '\t' || (ch.charCodeAt(0) >= 0x20 && ch.charCodeAt(0) !== 0x7f)).join('');

/** A line without its trailing spaces, in linear time (a regex would backtrack on long runs of spaces). */
function trimLine(line: string): string {
  let end = line.length;
  while (end > 0 && BLANK.has(line[end - 1])) end--;
  return line.slice(0, end);
}

/**
 * Text tidied for reading: Unix line ends, no trailing spaces, no more than one blank line in a row, no control
 * characters but tabs and line ends, trimmed, and cut at MAX_SOURCE_CHARS (`cut` says when it was).
 */
export function normaliseText(raw: string): { text: string; cut: boolean } {
  const lines = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => trimLine(dropControls(line)));
  const tidy = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (tidy.length <= MAX_SOURCE_CHARS) return { text: tidy, cut: false };
  return { text: tidy.slice(0, MAX_SOURCE_CHARS), cut: true };
}
