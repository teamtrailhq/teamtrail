import { describe, expect, it } from 'vitest';
import { greeting } from '../src/greeting';

const base = { version: '1.2.3', tagline: 'You pick the destination.', isTTY: true, columns: 120, noColor: false };
const BLAZE = '\x1b[38;2;255;107;44m';
const GREY = '\x1b[38;2;142;142;150m';

describe('greeting', () => {
  it('prints nothing when stdout is not a terminal, so pipes and scripts stay clean', () => {
    expect(greeting({ ...base, isTTY: false })).toBe('');
  });

  it('shows the logo with the name beside it, the version and the tagline', () => {
    const lines = greeting({ ...base, noColor: true }).split('\n');
    expect(lines.some((l) => l.includes('██▄▄ ▀▀ ▄▄██'))).toBe(true);
    expect(lines.find((l) => l.includes('teamtrail'))).toMatch(/▀▀▀ {4}▀▀▀ {6}teamtrail$/);
    expect(lines.find((l) => l.includes('v1.2.3'))).toMatch(/▄▄▄ {4}▄▄▄ {6}v1\.2\.3$/);
    expect(lines).toContain('  You pick the destination.');
    expect(lines.join('\n')).not.toContain('Teamtrail');
  });

  it('colours the cursor pointing up grey and the other five blaze', () => {
    const [, top, , , middle] = greeting(base).split('\n');
    expect(top).toContain(`${GREY}▄▄`);
    expect(top).not.toContain(BLAZE);
    expect(middle).toContain(`${BLAZE}▀▀▀`);
  });

  it('falls back to the name alone on a narrow terminal', () => {
    expect(greeting({ ...base, columns: 40 })).toContain('██▄▄');
    const narrow = greeting({ ...base, columns: 39, noColor: true });
    expect(narrow).not.toContain('█');
    expect(narrow).toContain('teamtrail  v1.2.3');
  });

  it('never exceeds the terminal width it was sized for', () => {
    for (const columns of [39, 40, 76, 120]) {
      for (const line of greeting({ ...base, columns, noColor: true }).split('\n')) {
        expect(line.length).toBeLessThanOrEqual(columns);
      }
    }
  });

  it('leaves out colour codes with NO_COLOR', () => {
    expect(greeting({ ...base, noColor: true })).not.toContain('\x1b[');
    expect(greeting(base)).toContain('\x1b[');
  });
});
