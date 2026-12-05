import type { PdfDoc, PdfObject } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { PdfLexer } from './pdfLexer';
import { valueOf, type PdfValue } from './pdfValue';
import { TextFinder } from './textFinder';

/** At most this many objects are read; a dictionary is read from at most DICT_SPAN characters. */
export const MAX_PDF_OBJECTS = 20000;
const DICT_SPAN = 1024 * 1024;
const MAX_TRAILERS = 100;

function readValue(s: string, from: number, end: number): PdfValue | undefined {
  const lx = new PdfLexer(s, from, Math.min(end, from + DICT_SPAN));
  const first = lx.next();
  return first ? valueOf(lx, first) : undefined;
}

/** Where a stream's data starts (after `stream` and its line end) and ends (before `endstream`). */
function streamSpan(o: { s: string; find: TextFinder; keyword: number; value?: PdfValue }) {
  const { s } = o;
  let start = o.keyword + 6;
  if (s[start] === '\r') start++;
  if (s[start] === '\n') start++;
  const length = pdfGet(o.value, 'Length');
  if (length?.kind === 'num' && Number.isInteger(length.v) && length.v >= 0) {
    const after = start + length.v;
    if (after <= s.length && /^\s*endstream/.test(s.slice(after, after + 32))) return { start, end: after };
  }
  const found = o.find.find('endstream', start);
  return { start, end: found < 0 ? s.length : found };
}

/** Where the next object header starts, leaving the scan where it was: no object's value runs into the next one. */
function peekNext(re: RegExp, s: string): number {
  const at = re.lastIndex;
  const next = re.exec(s);
  re.lastIndex = at;
  return next ? next.index : -1;
}

function scanObjects(s: string, find: TextFinder): Map<number, PdfObject> {
  const objects = new Map<number, PdfObject>();
  const re = /(\d{1,10})\s+(\d{1,5})\s+obj\b/g;
  for (let m = re.exec(s); m && objects.size < MAX_PDF_OBJECTS; m = re.exec(s)) {
    const body = m.index + m[0].length;
    const endobj = find.find('endobj', body);
    const keyword = find.find('stream', body);
    const hasStream = keyword >= 0 && (endobj < 0 || keyword < endobj);
    const nextObject = peekNext(re, s);
    const own = [hasStream ? keyword : endobj, nextObject].filter((n) => n >= 0);
    const value = readValue(s, body, Math.min(s.length, ...own));
    const stream = hasStream ? streamSpan({ s, find, keyword, value }) : undefined;
    objects.set(Number(m[1]), { value, stream });
    if (stream) re.lastIndex = Math.max(re.lastIndex, stream.end);
  }
  return objects;
}

function scanTrailers(s: string, find: TextFinder, objects: Map<number, PdfObject>): PdfValue[] {
  const trailers: PdfValue[] = [];
  for (let at = find.find('trailer', 0); at >= 0 && trailers.length < MAX_TRAILERS; at = find.find('trailer', at + 7)) {
    const v = readValue(s, at + 7, s.length);
    if (v?.kind === 'dict') trailers.push(v);
  }
  for (const obj of objects.values()) {
    const type = pdfGet(obj.value, 'Type');
    if (type?.kind === 'name' && type.v === 'XRef' && obj.value) trailers.push(obj.value);
  }
  return trailers;
}

/**
 * A PDF's objects, found by scanning for `n g obj` rather than trusting the cross-reference table (which damaged and
 * hostile files get wrong), skipping over each stream's data, and its trailers. Linear in the file's size.
 */
export function pdfScan(bytes: Buffer): PdfDoc {
  const s = bytes.toString('latin1');
  const find = new TextFinder(s);
  const objects = scanObjects(s, find);
  return { bytes, objects, trailers: scanTrailers(s, find, objects) };
}
