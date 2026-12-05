import { constants, inflateRawSync, inflateSync } from 'node:zlib';
import type { PdfBudget, PdfDoc, PdfObject } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { pdfResolve } from './pdfResolve';

/** One stream decodes to at most this. */
const MAX_STREAM_BYTES = 20 * 1024 * 1024;

type Filter = 'none' | 'flate' | 'other';

function filterOf(doc: PdfDoc, obj: PdfObject): Filter {
  const f = pdfResolve(doc, pdfGet(obj.value, 'Filter'));
  const names = f?.kind === 'arr' ? f.items.map((i) => pdfResolve(doc, i)) : [f];
  if (f === undefined || names.length === 0) return 'none';
  if (names.length > 1) return 'other';
  const name = names[0]?.kind === 'name' ? names[0].v : '';
  return name === 'FlateDecode' || name === 'Fl' ? 'flate' : 'other';
}

function predicted(doc: PdfDoc, obj: PdfObject): boolean {
  const params = pdfResolve(doc, pdfGet(obj.value, 'DecodeParms'));
  const first = params?.kind === 'arr' ? pdfResolve(doc, params.items[0]) : params;
  const predictor = pdfResolve(doc, pdfGet(first, 'Predictor'));
  return predictor?.kind === 'num' && predictor.v > 1;
}

function inflate(data: Buffer, limit: number): Buffer | undefined {
  const options = { maxOutputLength: Math.max(1, limit), finishFlush: constants.Z_SYNC_FLUSH };
  try {
    return inflateSync(data, options);
  } catch {
    try {
      return inflateRawSync(data, options);
    } catch {
      return undefined;
    }
  }
}

/**
 * A stream's decoded bytes: unfiltered, or FlateDecode without a predictor (a truncated stream gives what it holds).
 * Any other filter (images, fonts' own encodings) gives undefined, as does a stream past 20 MB or past what is left
 * of the document's budget, which it spends.
 */
export function pdfStream(o: { doc: PdfDoc; obj: PdfObject | undefined; budget: PdfBudget }): Buffer | undefined {
  const { doc, obj, budget } = o;
  if (!obj?.stream || budget.left <= 0) return undefined;
  const raw = doc.bytes.subarray(obj.stream.start, obj.stream.end);
  const limit = Math.min(MAX_STREAM_BYTES, budget.left);
  const filter = filterOf(doc, obj);
  if (filter === 'other' || predicted(doc, obj)) return undefined;
  const out = filter === 'flate' ? inflate(raw, limit) : raw;
  if (!out || out.length > limit) return undefined;
  budget.left -= out.length;
  return out;
}
