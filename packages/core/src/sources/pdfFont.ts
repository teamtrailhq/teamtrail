import type { PdfBudget, PdfDoc } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { pdfResolve } from './pdfResolve';
import { pdfStream } from './pdfStream';
import { pdfToUnicode, type ToUnicode } from './pdfToUnicode';
import type { PdfValue } from './pdfValue';
import { utf16be } from './utf16be';
import { winAnsi } from './winAnsi';

/** How a font's string bytes become text. */
export type FontDecoder = (bytes: Buffer) => string;

function byMap(cmap: ToUnicode): FontDecoder {
  return (bytes) => {
    let out = '';
    for (let i = 0; i + cmap.codeBytes <= bytes.length; i += cmap.codeBytes) {
      const code = bytes.readUIntBE(i, cmap.codeBytes);
      const mapped = cmap.map.get(code);
      if (mapped !== undefined) out += mapped;
      else if (cmap.codeBytes === 1) out += winAnsi(bytes.subarray(i, i + 1));
    }
    return out;
  };
}

function nameOf(v: PdfValue | undefined): string {
  return v?.kind === 'name' ? v.v : '';
}

/**
 * The decoder of a font dictionary: through its ToUnicode CMap when it has one (two-byte codes for a Type0 font,
 * one byte otherwise, unless the CMap says); a Type0 font with a UCS-2 encoding as UTF-16; one with neither gives no
 * text (its codes are glyph ids); a simple font as WinAnsi.
 */
export function pdfFont(o: { doc: PdfDoc; font: PdfValue | undefined; budget: PdfBudget }): FontDecoder {
  const { doc } = o;
  const font = pdfResolve(doc, o.font);
  const type0 = nameOf(pdfResolve(doc, pdfGet(font, 'Subtype'))) === 'Type0';
  const ref = pdfGet(font, 'ToUnicode');
  const obj = ref?.kind === 'ref' ? doc.objects.get(ref.n) : undefined;
  const cmap = pdfStream({ doc, obj, budget: o.budget });
  if (cmap) return byMap(pdfToUnicode({ cmap, fallbackBytes: type0 ? 2 : 1 }));
  if (!type0) return winAnsi;
  const encoding = nameOf(pdfResolve(doc, pdfGet(font, 'Encoding')));
  return /UCS2|UTF16/.test(encoding) ? utf16be : () => '';
}
