import type { PdfValue } from './pdfValue';

/** An entry of a dictionary value, or undefined when it isn't a dictionary or has no such key. */
export function pdfGet(v: PdfValue | undefined, key: string): PdfValue | undefined {
  return v?.kind === 'dict' ? v.map.get(key) : undefined;
}
