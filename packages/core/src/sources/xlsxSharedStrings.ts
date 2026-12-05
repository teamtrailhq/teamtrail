import { xmlTokens } from './xmlTokens';

/** The shared strings of a workbook (`xl/sharedStrings.xml`), in order: each `<si>`'s text runs, phonetic runs aside. */
export function xlsxSharedStrings(xml: string): string[] {
  const strings: string[] = [];
  let current: string[] | undefined;
  let inText = false;
  let phonetic = 0;
  for (const t of xmlTokens(xml)) {
    if (t.kind === 'text') {
      if (current && inText && phonetic === 0) current.push(t.text);
      continue;
    }
    const open = t.kind === 'open';
    if (t.kind === 'self') {
      if (t.name === 'si') strings.push('');
      continue;
    }
    if (t.name === 'si' && open) current = [];
    if (t.name === 'si' && !open) strings.push((current ?? []).join(''));
    if (t.name === 'si' && !open) current = undefined;
    if (t.name === 't') inText = open;
    if (t.name === 'rPh') phonetic += open ? 1 : -1;
  }
  return strings;
}
