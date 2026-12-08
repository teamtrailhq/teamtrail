/** Where a row's text starts: two spaces, then the label padded to 16. */
const AT = 18;
/** Starts a line that must stay whole: a command, a rule or config to copy. Never printed. */
const WHOLE = '\u0001';

/**
 * connect's summary layout, in one place: rows (`  Label           text`), notes under the text column (`pad`), and
 * lines to copy marked `whole` where they are written, so wrapping (summaryWrap.ts) never splits them.
 */
export const summary = {
  at: AT,
  pad: ' '.repeat(AT),
  mark: WHOLE,
  /** A row: its label, then its text at the text column. */
  row: (label: string, text: string) => `  ${label.padEnd(AT - 2)}${text}`,
  /** A line to copy as it is: kept whole at any width. */
  whole: (line: string) => `${WHOLE}${line}`,
  /** The terminal's width for the summary, at most 100; Infinity when stdout isn't a terminal. */
  width: () => (process.stdout.isTTY ? Math.min(process.stdout.columns || 100, 100) : Infinity),
};
