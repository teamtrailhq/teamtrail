import type { PdfDoc } from './pdfDoc';
import type { PdfValue } from './pdfValue';

/** A value with references followed (a few hops at most), or undefined when one leads nowhere. */
export function pdfResolve(doc: PdfDoc, v: PdfValue | undefined): PdfValue | undefined {
  let current = v;
  for (let hops = 0; current?.kind === 'ref' && hops < 8; hops++) current = doc.objects.get(current.n)?.value;
  return current?.kind === 'ref' ? undefined : current;
}
