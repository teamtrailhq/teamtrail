import { PdfLexer, type PdfToken } from './pdfLexer';
import { utf16be } from './utf16be';

/** A font's ToUnicode map: how many bytes each code takes, and each code's text. */
export type ToUnicode = { codeBytes: number; map: Map<number, string> };

const MAX_ENTRIES = 100000;
const MAX_RANGE = 65536;

const codeOf = (b: Buffer) => (b.length >= 1 && b.length <= 4 ? b.readUIntBE(0, b.length) : -1);
const isEnd = (t: PdfToken | undefined, word: string) => !t || (t.kind === 'word' && t.v === word);

function shifted(dst: string, by: number): string {
  if (!dst) return dst;
  const last = dst.charCodeAt(dst.length - 1) + by;
  return last <= 0xffff ? dst.slice(0, -1) + String.fromCharCode(last) : '';
}

function addRange(o: { map: Map<number, string>; lo: number; hi: number; dst: PdfToken; lx: PdfLexer }): void {
  const { map, lo, hi, lx } = o;
  const span = Math.min(hi, lo + MAX_RANGE - 1);
  if (o.dst.kind === 'str') {
    const base = utf16be(o.dst.bytes);
    for (let c = lo; c <= span && map.size < MAX_ENTRIES; c++) map.set(c, shifted(base, c - lo));
    return;
  }
  if (o.dst.kind !== 'punct' || o.dst.v !== '[') return;
  let c = lo;
  for (let t = lx.next(); t && !(t.kind === 'punct' && t.v === ']'); t = lx.next()) {
    if (t.kind === 'str' && c <= span && map.size < MAX_ENTRIES) map.set(c, utf16be(t.bytes));
    c++;
  }
}

function readSection(lx: PdfLexer, word: string, out: ToUnicode & { sized: boolean }): void {
  const endWord = word.replace('begin', 'end');
  for (let t = lx.next(); !isEnd(t, endWord); t = lx.next()) {
    const second = lx.next();
    if (t?.kind !== 'str' || second?.kind !== 'str') continue;
    if (word === 'begincodespacerange' && !out.sized) out.codeBytes = Math.min(4, Math.max(1, t.bytes.length));
    if (word === 'begincodespacerange') out.sized = true;
    if (word === 'beginbfchar' && out.map.size < MAX_ENTRIES) out.map.set(codeOf(t.bytes), utf16be(second.bytes));
    const dst = word === 'beginbfrange' ? lx.next() : undefined;
    if (dst) addRange({ map: out.map, lo: codeOf(t.bytes), hi: codeOf(second.bytes), dst, lx });
  }
}

/**
 * Reads a ToUnicode CMap: its code space (the byte length of the first range; `fallbackBytes` without one), and its
 * `bfchar` and `bfrange` entries, ranges to a start string or to an array. Bounded to 100,000 codes.
 */
export function pdfToUnicode(o: { cmap: Buffer; fallbackBytes: number }): ToUnicode {
  const out = { codeBytes: o.fallbackBytes, map: new Map<number, string>(), sized: false };
  const lx = new PdfLexer(o.cmap.toString('latin1'));
  const sections = new Set(['begincodespacerange', 'beginbfchar', 'beginbfrange']);
  for (let t = lx.next(); t; t = lx.next()) {
    if (t.kind === 'word' && sections.has(t.v)) readSection(lx, t.v, out);
  }
  return { codeBytes: out.codeBytes, map: out.map };
}
