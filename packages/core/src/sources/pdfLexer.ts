/** One token of PDF syntax. Strings, literal or hex, are their bytes. */
export type PdfToken =
  | { kind: 'num'; v: number }
  | { kind: 'name'; v: string }
  | { kind: 'str'; bytes: Buffer }
  | { kind: 'punct'; v: '[' | ']' | '<<' | '>>' | '{' | '}' }
  | { kind: 'word'; v: string };

const WHITE = new Set([0, 9, 10, 12, 13, 32]);
const DELIM = new Set([...'()<>[]{}/%'].map((c) => c.charCodeAt(0)));
const ESCAPES: Record<string, number> = { n: 10, r: 13, t: 9, b: 8, f: 12, '(': 40, ')': 41, '\\': 92 };

/**
 * Reads PDF tokens from a latin1 string between `pos` and `end`, never past it. Linear: every token moves on by at
 * least one character, and malformed input ends a token instead of throwing.
 */
export class PdfLexer {
  constructor(
    readonly s: string,
    public pos = 0,
    readonly end = s.length,
  ) {}

  private code(i: number): number {
    return i < this.end ? this.s.charCodeAt(i) : -1;
  }

  private regular(i: number): boolean {
    const c = this.code(i);
    return c >= 0 && !WHITE.has(c) && !DELIM.has(c);
  }

  skipSpace(): void {
    for (;;) {
      const c = this.code(this.pos);
      if (c === 37) {
        while (this.pos < this.end && this.code(this.pos) !== 10 && this.code(this.pos) !== 13) this.pos++;
      } else if (c >= 0 && WHITE.has(c)) this.pos++;
      else return;
    }
  }

  next(): PdfToken | undefined {
    for (;;) {
      this.skipSpace();
      if (this.pos >= this.end) return undefined;
      const token = this.tokenHere();
      if (token) return token;
      this.pos++;
    }
  }

  /** The token at `pos`, or undefined for a stray delimiter (a `)` or a lone `>`). */
  private tokenHere(): PdfToken | undefined {
    const ch = this.s[this.pos];
    const two = this.s.slice(this.pos, this.pos + 2);
    if (ch === '(') return this.literal();
    if (two === '<<' || two === '>>') return this.punct(two, 2);
    if (ch === '<') return this.hex();
    if (ch === '[' || ch === ']' || ch === '{' || ch === '}') return this.punct(ch, 1);
    if (ch === '/') return this.name();
    return this.regular(this.pos) ? this.word() : undefined;
  }

  private punct(v: '[' | ']' | '<<' | '>>' | '{' | '}', n: number): PdfToken {
    this.pos += n;
    return { kind: 'punct', v };
  }

  private word(): PdfToken {
    const start = this.pos;
    while (this.regular(this.pos)) this.pos++;
    const v = this.s.slice(start, this.pos);
    const n = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;
    return Number.isFinite(n) ? { kind: 'num', v: n } : { kind: 'word', v };
  }

  private name(): PdfToken {
    const start = ++this.pos;
    while (this.regular(this.pos)) this.pos++;
    const raw = this.s.slice(start, this.pos);
    return {
      kind: 'name',
      v: raw.replace(/#([0-9a-fA-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))),
    };
  }

  private hex(): PdfToken {
    const close = this.s.indexOf('>', this.pos);
    const stop = close < 0 || close > this.end ? this.end : close;
    let digits = this.s.slice(this.pos + 1, stop).replace(/[^0-9a-fA-F]/g, '');
    this.pos = Math.min(this.end, stop + 1);
    if (digits.length % 2) digits += '0';
    return { kind: 'str', bytes: Buffer.from(digits, 'hex') };
  }

  private literal(): PdfToken {
    const out: number[] = [];
    let depth = 0;
    let i = this.pos + 1;
    while (i < this.end) {
      const c = this.s.charCodeAt(i);
      if (c === 92) {
        i = this.escape(i + 1, out);
        continue;
      }
      if (c === 41 && depth === 0) break;
      if (c === 40) depth++;
      if (c === 41) depth--;
      out.push(c & 0xff);
      i++;
    }
    this.pos = Math.min(this.end, i + 1);
    return { kind: 'str', bytes: Buffer.from(out) };
  }

  /** Reads the escape after a backslash at `i` into `out`; returns where reading goes on. */
  private escape(i: number, out: number[]): number {
    const ch = this.s[i];
    if (ch === undefined || i >= this.end) return i;
    if (ESCAPES[ch] !== undefined) out.push(ESCAPES[ch]);
    if (ESCAPES[ch] !== undefined) return i + 1;
    if (ch === '\r') return this.s[i + 1] === '\n' ? i + 2 : i + 1;
    if (ch === '\n') return i + 1;
    const octal = /^[0-7]{1,3}/.exec(this.s.slice(i, Math.min(i + 3, this.end)))?.[0];
    if (!octal) {
      out.push(this.s.charCodeAt(i) & 0xff);
      return i + 1;
    }
    out.push(parseInt(octal, 8) & 0xff);
    return i + octal.length;
  }
}
