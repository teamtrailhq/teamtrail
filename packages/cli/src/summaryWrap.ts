import { summary } from './summaryLayout';

/**
 * One line of connect's summary wrapped at `width`, continued under the text column, so a long note never runs back
 * under the labels. Only rows (`  Label   text`) and their notes are prose and wrap; a line marked `summary.whole`
 * (a command, a rule or config to copy) and any other line stay whole. The mark is removed either way.
 */
export function wrapSummaryLine(line: string, width: number): string[] {
  if (line.startsWith(summary.mark)) return [line.slice(summary.mark.length)];
  if (line.length <= width) return [line];
  const indent = line.length - line.trimStart().length;
  if (indent !== 2 && indent !== summary.at) return [line];
  // single spaces split words; the label's padding never does
  const words = line.slice(indent === 2 ? 0 : summary.at).split(/(?<=\S) (?=\S)/);
  const out: string[] = [];
  let current = indent === 2 ? words[0] : `${summary.pad}${words[0]}`;
  for (const word of words.slice(1)) {
    if (`${current} ${word}`.length > width) {
      out.push(current);
      current = `${summary.pad}${word}`;
    } else current = `${current} ${word}`;
  }
  return [...out, current];
}
