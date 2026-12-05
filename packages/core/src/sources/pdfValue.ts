import type { PdfLexer, PdfToken } from './pdfLexer';

/** A PDF object as read: a reference stays a reference until something resolves it. */
export type PdfValue =
  | { kind: 'num'; v: number }
  | { kind: 'name'; v: string }
  | { kind: 'str'; bytes: Buffer }
  | { kind: 'ref'; n: number }
  | { kind: 'arr'; items: PdfValue[] }
  | { kind: 'dict'; map: Map<string, PdfValue> }
  | { kind: 'word'; v: string };

/** Nesting deeper than this ends the value: hostile files nest arrays thousands deep. */
const MAX_DEPTH = 32;

/** `n G R` after a number already read: a reference, else the lexer is left where it was. */
function refAfter(lx: PdfLexer, n: number): PdfValue | undefined {
  if (!Number.isInteger(n) || n < 0) return undefined;
  const at = lx.pos;
  const gen = lx.next();
  const r = gen?.kind === 'num' ? lx.next() : undefined;
  if (r?.kind === 'word' && r.v === 'R') return { kind: 'ref', n };
  lx.pos = at;
  return undefined;
}

function arrayOf(lx: PdfLexer, depth: number): PdfValue {
  const items: PdfValue[] = [];
  for (let t = lx.next(); t && !(t.kind === 'punct' && t.v === ']'); t = lx.next()) {
    const v = valueOf(lx, t, depth + 1);
    if (v) items.push(v);
  }
  return { kind: 'arr', items };
}

function dictOf(lx: PdfLexer, depth: number): PdfValue {
  const map = new Map<string, PdfValue>();
  for (let t = lx.next(); t && !(t.kind === 'punct' && t.v === '>>'); t = lx.next()) {
    if (t.kind !== 'name') continue;
    const next = lx.next();
    const v = next ? valueOf(lx, next, depth + 1) : undefined;
    if (v) map.set(t.v, v);
    if (next?.kind === 'punct' && next.v === '>>') break;
  }
  return { kind: 'dict', map };
}

/** The value that starts with token `t`, reading on from the lexer as needed. */
export function valueOf(lx: PdfLexer, t: PdfToken, depth = 0): PdfValue | undefined {
  if (depth > MAX_DEPTH) return undefined;
  switch (t.kind) {
    case 'num':
      return refAfter(lx, t.v) ?? t;
    case 'name':
    case 'str':
    case 'word':
      return t;
    case 'punct':
      if (t.v === '[') return arrayOf(lx, depth);
      if (t.v === '<<') return dictOf(lx, depth);
      return undefined;
    default: {
      const never: never = t;
      return never;
    }
  }
}
