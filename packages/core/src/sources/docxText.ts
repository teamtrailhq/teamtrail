import { xmlTokens } from './xmlTokens';

/** What a tag adds to the text, given whether it is in a table cell. */
function breakFor(tag: string, inCell: boolean): string {
  switch (tag) {
    case 'w:tab':
      return '\t';
    case 'w:br':
    case 'w:cr':
    case '/w:tr':
      return '\n';
    case '/w:tc':
      return '\t';
    case '/w:p':
      return inCell ? ' ' : '\n';
    default:
      return '';
  }
}

/**
 * The text of a Word document's `word/document.xml`: each paragraph on its own line, tabs and line breaks kept, a
 * table's cells separated by tabs and its rows by lines. Deleted text and field codes are left out.
 */
export function docxText(xml: string): string {
  const out: string[] = [];
  let inText = false;
  let cells = 0;
  for (const t of xmlTokens(xml)) {
    if (t.kind === 'text') {
      if (inText) out.push(t.text);
      continue;
    }
    if (t.kind === 'open') {
      if (t.name === 'w:t') inText = true;
      if (t.name === 'w:tc') cells++;
      continue;
    }
    if (t.kind === 'close') {
      if (t.name === 'w:t') inText = false;
      if (t.name === 'w:tc') cells = Math.max(0, cells - 1);
      out.push(breakFor(`/${t.name}`, cells > 0));
      continue;
    }
    out.push(breakFor(t.name, cells > 0));
  }
  return out.join('');
}
