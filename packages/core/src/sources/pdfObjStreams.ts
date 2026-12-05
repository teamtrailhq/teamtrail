import type { PdfBudget, PdfDoc, PdfObject } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { PdfLexer } from './pdfLexer';
import { MAX_PDF_OBJECTS } from './pdfScan';
import { pdfStream } from './pdfStream';
import { valueOf } from './pdfValue';

function numberOf(obj: PdfObject, key: string): number {
  const v = pdfGet(obj.value, key);
  return v?.kind === 'num' && Number.isInteger(v.v) && v.v >= 0 ? v.v : -1;
}

/** The object numbers and offsets an object stream's header lists. */
function header(s: string, count: number, first: number): Array<{ n: number; at: number }> {
  const lx = new PdfLexer(s, 0, Math.min(first, s.length));
  const pairs: Array<{ n: number; at: number }> = [];
  for (let i = 0; i < count; i++) {
    const n = lx.next();
    const at = lx.next();
    if (n?.kind !== 'num' || at?.kind !== 'num') break;
    pairs.push({ n: n.v, at: first + at.v });
  }
  return pairs;
}

function expand(doc: PdfDoc, obj: PdfObject, budget: PdfBudget): void {
  const first = numberOf(obj, 'First');
  const count = Math.min(numberOf(obj, 'N'), MAX_PDF_OBJECTS);
  const data = first >= 0 && count > 0 ? pdfStream({ doc, obj, budget }) : undefined;
  if (!data) return;
  const s = data.toString('latin1');
  const pairs = header(s, count, first);
  pairs.forEach((p, i) => {
    if (doc.objects.has(p.n) || doc.objects.size >= MAX_PDF_OBJECTS) return;
    const lx = new PdfLexer(s, p.at, pairs[i + 1]?.at ?? s.length);
    const t = lx.next();
    const value = t ? valueOf(lx, t) : undefined;
    if (value) doc.objects.set(p.n, { value });
  });
}

/**
 * Adds the objects kept inside object streams (`/Type /ObjStm`) to the document, never over one defined on its own.
 * Their decoding spends the budget like any stream's.
 */
export function pdfObjStreams(doc: PdfDoc, budget: PdfBudget): void {
  const streams = [...doc.objects.values()].filter((o) => {
    const type = pdfGet(o.value, 'Type');
    return type?.kind === 'name' && type.v === 'ObjStm';
  });
  for (const obj of streams) expand(doc, obj, budget);
}
