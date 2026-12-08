import { columnIndex } from './columnIndex';
import { xmlAttr } from './xmlAttr';
import { xmlTokens } from './xmlTokens';

type Cell = { col?: number; type: string; value: string[] };

function cellText(cell: Cell, shared: string[]): string {
  const raw = cell.value.join('');
  if (cell.type === 's') return shared[Number(raw)] ?? '';
  if (cell.type === 'b') return raw === '1' ? 'TRUE' : 'FALSE';
  return raw;
}

function rowLine(cells: Array<{ col?: number; text: string }>): string {
  const line: string[] = [];
  for (const c of cells) {
    const at = c.col ?? line.length;
    while (line.length < at) line.push('');
    line[at] = c.text.replace(/[\t\r\n]+/g, ' ');
  }
  // trailing empty cells dropped one by one: a regex over the joined tabs backtracks quadratically on a row with a
  // long run of empty cells in the middle
  while (line.length && !line[line.length - 1]) line.pop();
  return line.join('\t');
}

/**
 * One worksheet's rows as tab-separated lines, at most `maxRows` of them: each cell's value (a shared string, an
 * inline string, a boolean, or the number or formula result as stored) in its column. Empty rows are left out.
 */
export function xlsxSheetRows(o: { xml: string; shared: string[]; maxRows: number }): string[] {
  const rows: string[] = [];
  let cells: Array<{ col?: number; text: string }> = [];
  let cell: Cell | undefined;
  let inValue = false;
  for (const t of xmlTokens(o.xml)) {
    if (rows.length >= o.maxRows) break;
    if (t.kind === 'text') {
      if (cell && inValue) cell.value.push(t.text);
      continue;
    }
    if (t.kind === 'self') continue;
    const open = t.kind === 'open';
    if (t.name === 'c' && open)
      cell = { col: columnIndex(xmlAttr(t.attrs, 'r')), type: xmlAttr(t.attrs, 't') ?? 'n', value: [] };
    if (t.name === 'c' && !open && cell) cells.push({ col: cell.col, text: cellText(cell, o.shared) });
    if (t.name === 'c' && !open) cell = undefined;
    if (t.name === 'v' || t.name === 't') inValue = open;
    if (t.name === 'row' && !open) {
      const line = rowLine(cells);
      if (line.trim()) rows.push(line);
      cells = [];
    }
  }
  return rows;
}
