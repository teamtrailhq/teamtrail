import { describe, expect, it } from 'vitest';
import { wrapSummaryLine } from '../src/summaryWrap';

const PAD = ' '.repeat(18);

describe("connect's summary in a narrow terminal", () => {
  it('wraps a row under its text column, never under the labels', () => {
    const line =
      '  Version         pinned to teamtrail@0.97.0: agents start exactly this version, not the newest on npm';
    const lines = wrapSummaryLine(line, 60);
    expect(lines[0]).toBe('  Version         pinned to teamtrail@0.97.0: agents start');
    expect(lines.slice(1).every((l) => l.startsWith(PAD) && l[18] !== ' ' && l.length <= 60)).toBe(true);
    expect(lines.join(' ').replace(/\s+/g, ' ')).toBe(line.replace(/\s+/g, ' '));
  });

  it('wraps a note the same way', () => {
    const note = `${PAD}Commands still ask you as before, and a new network domain asks too.`;
    expect(wrapSummaryLine(note, 50).every((l) => l.startsWith(PAD) && l.length <= 50)).toBe(true);
  });

  it('keeps rules to copy and short lines whole', () => {
    const rule = `${PAD}+ permissions.deny: Read(//Users/someone/.config/teamtrail/**) and a long tail to copy whole`;
    expect(wrapSummaryLine(rule, 40)).toEqual([rule]);
    expect(wrapSummaryLine('  Sandbox         on', 40)).toEqual(['  Sandbox         on']);
  });
});
