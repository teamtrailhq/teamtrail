import { xmlTokens } from './xmlTokens';

/**
 * The text of a DrawingML part (a slide or its notes): `<a:t>` runs, a line per paragraph and per `<a:br/>`. Field
 * text (`<a:fld>`, such as a slide number) is left out.
 */
export function drawingText(xml: string): string {
  const out: string[] = [];
  let inText = false;
  let fields = 0;
  for (const t of xmlTokens(xml)) {
    if (t.kind === 'text') {
      if (inText && fields === 0) out.push(t.text);
    } else if (t.kind === 'open') {
      if (t.name === 'a:t') inText = true;
      if (t.name === 'a:fld') fields++;
    } else if (t.kind === 'close') {
      if (t.name === 'a:t') inText = false;
      if (t.name === 'a:fld') fields = Math.max(0, fields - 1);
      if (t.name === 'a:p') out.push('\n');
    } else if (t.name === 'a:br') {
      out.push('\n');
    }
  }
  return out.join('');
}
