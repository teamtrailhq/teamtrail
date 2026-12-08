/** Where a row's text starts: two spaces, then the label padded to 16. */
const TEXT_AT = 18;
const PAD = ' '.repeat(TEXT_AT);

/**
 * One line of connect's summary wrapped at `width`, continued under the text column, so a long note never runs
 * back under the labels. Only rows (`  Label   text`) and their notes wrap; rules to copy (`+ …`) and code stay whole.
 */
export function wrapSummaryLine(line: string, width: number): string[] {
  if (line.length <= width) return [line];
  const indent = line.length - line.trimStart().length;
  if (line.trimStart().startsWith('+ ') || (indent !== 2 && indent !== TEXT_AT)) return [line];
  // single spaces split words; the label's padding never does
  const words = line.slice(indent === 2 ? 0 : TEXT_AT).split(/(?<=\S) (?=\S)/);
  const out: string[] = [];
  let current = indent === 2 ? words[0] : `${PAD}${words[0]}`;
  for (const word of words.slice(1)) {
    if (`${current} ${word}`.length > width) {
      out.push(current);
      current = `${PAD}${word}`;
    } else current = `${current} ${word}`;
  }
  return [...out, current];
}
