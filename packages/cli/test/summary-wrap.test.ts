import { describe, expect, it } from 'vitest';
import { summary } from '../src/summaryLayout';
import { wrapSummaryLine } from '../src/summaryWrap';

const PAD = summary.pad;

describe("connect's summary in a narrow terminal", () => {
  it('wraps a row under its text column, never under the labels', () => {
    const line = summary.row(
      'Version',
      'pinned to teamtrail@0.97.0: agents start exactly this version, not the newest on npm',
    );
    const lines = wrapSummaryLine(line, 60);
    expect(lines[0]).toBe('  Version         pinned to teamtrail@0.97.0: agents start');
    expect(lines.slice(1).every((l) => l.startsWith(PAD) && l[18] !== ' ' && l.length <= 60)).toBe(true);
    expect(lines.join(' ').replace(/\s+/g, ' ')).toBe(line.replace(/\s+/g, ' '));
  });

  it('wraps a note the same way', () => {
    const note = `${PAD}Commands still ask you as before, and a new network domain asks too.`;
    expect(wrapSummaryLine(note, 50).every((l) => l.startsWith(PAD) && l.length <= 50)).toBe(true);
  });

  it('keeps a line marked whole as it is, without the mark, at any width', () => {
    const command = `${PAD}claude mcp add teamtrail -- npx -y teamtrail@0.97.1 mcp --dir .teamtrail`;
    expect(wrapSummaryLine(summary.whole(command), 40)).toEqual([command]);
    expect(wrapSummaryLine(summary.whole(command), Infinity)).toEqual([command]);
    expect(wrapSummaryLine('  Sandbox         on', 40)).toEqual(['  Sandbox         on']);
  });

  it('puts every label’s text at the same column', () => {
    for (const label of ['/scout command', '/scout prompt', 'MCP server', 'Config folder'])
      expect(summary.row(label, 'x').indexOf('x')).toBe(summary.at);
  });
});
