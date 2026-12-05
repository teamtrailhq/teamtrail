import { ooxmlRels } from './ooxmlRels';
import { xlsxSharedStrings } from './xlsxSharedStrings';
import { xlsxSheetRows } from './xlsxSheetRows';
import { xmlAttr } from './xmlAttr';
import { xmlTokens } from './xmlTokens';
import { readZip } from './zipEntries';

/** All the sheets together give at most this many rows. */
const MAX_ROWS = 5000;

const wanted = (name: string) =>
  name === 'xl/workbook.xml' ||
  name === 'xl/_rels/workbook.xml.rels' ||
  name === 'xl/sharedStrings.xml' ||
  /^xl\/worksheets\/[^/]+\.xml$/.test(name);

function sheetsOf(parts: Map<string, Buffer>): Array<{ name: string; part: string }> {
  const workbook = parts.get('xl/workbook.xml')?.toString('utf8') ?? '';
  const relsXml = parts.get('xl/_rels/workbook.xml.rels')?.toString('utf8') ?? '';
  const rels = ooxmlRels({ xml: relsXml, partDir: 'xl' });
  const sheets: Array<{ name: string; part: string }> = [];
  for (const t of xmlTokens(workbook)) {
    if ((t.kind !== 'self' && t.kind !== 'open') || t.name !== 'sheet') continue;
    const id = xmlAttr(t.attrs, 'r:id');
    const part = rels.find((r) => r.id === id)?.target;
    if (part) sheets.push({ name: xmlAttr(t.attrs, 'name') ?? part, part });
  }
  return sheets;
}

/** The text of an Excel workbook: `## Sheet <name>` and its rows as tab-separated lines, 5,000 rows in all. */
export function xlsxText(bytes: Buffer): string {
  const parts = readZip(bytes, wanted);
  const shared = xlsxSharedStrings(parts.get('xl/sharedStrings.xml')?.toString('utf8') ?? '');
  const out: string[] = [];
  let room = MAX_ROWS;
  for (const sheet of sheetsOf(parts)) {
    const xml = parts.get(sheet.part)?.toString('utf8');
    if (!xml || room <= 0) continue;
    const rows = xlsxSheetRows({ xml, shared, maxRows: room });
    room -= rows.length;
    out.push(`## Sheet ${sheet.name}\n\n${rows.join('\n')}`);
  }
  return out.join('\n\n');
}
