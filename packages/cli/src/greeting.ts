/**
 * The logo, six block cursors around an open centre, drawn from its own geometry (the 200-unit square of
 * `packages/scout-avatar`'s mark) in half blocks: two pixels a cell, so it keeps its shape in a terminal's tall cells.
 */
const MARK = [
  '       ▄▄       ',
  '       ██       ',
  '  ██▄▄ ▀▀ ▄▄██  ',
  '   ▀▀▀    ▀▀▀   ',
  '   ▄▄▄    ▄▄▄   ',
  '  ██▀▀ ▄▄ ▀▀██  ',
  '       ██       ',
  '       ▀▀       ',
];
/** The cursor pointing up is grey, the other five blaze: rows 0–2 of the middle two columns. */
const isGrey = (row: number, col: number) => row <= 2 && (col === 7 || col === 8);
/** The rows beside which the name and the version sit, the mark's middle. */
const NAME_ROW = 3;
const VERSION_ROW = 4;
const GAP = '   ';
const MIN_COLUMNS = 40;
const BLAZE = '\x1b[38;2;255;107;44m';
const GREY = '\x1b[38;2;142;142;150m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

const inkOf = (row: number, col: number) => (isGrey(row, col) ? GREY : BLAZE);

function markRow(row: number, color: boolean): string {
  const line = MARK[row];
  if (!color) return line;
  let out = '';
  let ink = '';
  for (let col = 0; col < line.length; col++) {
    const ch = line[col];
    // a space takes no colour, so the ink carries on over it
    const want = ch === ' ' ? ink : inkOf(row, col);
    if (want !== ink) out += want;
    ink = want;
    out += ch;
  }
  return out + RESET;
}

/**
 * The start-up greeting, sized to the terminal: the logo with the name beside it, as the brand's wordmark, then the
 * tagline. Only for people: returns nothing when stdout isn't a terminal, so pipes, logs and scripts see plain output.
 * `NO_COLOR` keeps the logo and drops the colour.
 */
export function greeting({
  version,
  tagline,
  isTTY,
  columns,
  noColor,
}: {
  version: string;
  tagline: string;
  isTTY: boolean;
  columns: number;
  noColor: boolean;
}) {
  if (!isTTY) return '';
  const bold = noColor ? '' : BOLD;
  const dim = noColor ? '' : DIM;
  const reset = noColor ? '' : RESET;
  const footer = `  ${dim}${tagline}${reset}`;
  if (columns < MIN_COLUMNS) return `\n  ${bold}teamtrail${reset}  ${dim}v${version}${reset}\n${footer}\n\n`;
  const beside: Record<number, string> = {
    [NAME_ROW]: `${GAP}${bold}teamtrail${reset}`,
    [VERSION_ROW]: `${GAP}${dim}v${version}${reset}`,
  };
  const rows = MARK.map((_, row) => `  ${markRow(row, !noColor)}${beside[row] ?? ''}`.trimEnd());
  return `\n${rows.join('\n')}\n\n${footer}\n\n`;
}
