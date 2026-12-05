import type { PdfBudget, PdfDoc } from './pdfDoc';
import { pdfFont, type FontDecoder } from './pdfFont';
import { pdfGet } from './pdfGet';
import { PdfLexer } from './pdfLexer';
import { pdfResolve } from './pdfResolve';
import { pdfStream } from './pdfStream';
import { valueOf, type PdfValue } from './pdfValue';
import { skipInlineImage } from './skipInlineImage';
import type { TextOut } from './textOut';
import { winAnsi } from './winAnsi';

/** What reading a page's content needs: the document, its resources, the shared budget, fonts already read. */
export type ContentContext = {
  doc: PdfDoc;
  resources: PdfValue | undefined;
  budget: PdfBudget;
  fonts: Map<PdfValue, FontDecoder>;
  out: TextOut;
  depth: number;
};

/** A TJ kerning number below this (in thousandths of a text unit) reads as a space between words. */
const WORD_GAP = -200;
const MAX_FORM_DEPTH = 4;
const MAX_OPERANDS = 64;

type State = { decode: FontDecoder; lineY?: number };

const num = (v: PdfValue | undefined) => (v?.kind === 'num' ? v.v : 0);

function resource(ctx: ContentContext, kind: string, name: PdfValue | undefined): PdfValue | undefined {
  const group = pdfResolve(ctx.doc, pdfGet(pdfResolve(ctx.doc, ctx.resources), kind));
  return name?.kind === 'name' ? pdfGet(group, name.v) : undefined;
}

function fontFor(ctx: ContentContext, name: PdfValue | undefined): FontDecoder {
  const font = pdfResolve(ctx.doc, resource(ctx, 'Font', name));
  if (!font) return winAnsi;
  const known = ctx.fonts.get(font);
  if (known) return known;
  const decoder = pdfFont({ doc: ctx.doc, font, budget: ctx.budget });
  ctx.fonts.set(font, decoder);
  return decoder;
}

function show(ctx: ContentContext, st: State, v: PdfValue | undefined): void {
  if (v?.kind === 'str') ctx.out.text(st.decode(v.bytes));
  if (v?.kind !== 'arr') return;
  for (const item of v.items) {
    if (item.kind === 'str') ctx.out.text(st.decode(item.bytes));
    if (item.kind === 'num' && item.v < WORD_GAP) ctx.out.space();
  }
}

function moveTo(ctx: ContentContext, st: State, y: number): void {
  if (st.lineY !== undefined && Math.abs(y - st.lineY) > 0.01) ctx.out.newline();
  st.lineY = y;
}

function form(ctx: ContentContext, name: PdfValue | undefined): void {
  const ref = resource(ctx, 'XObject', name);
  const obj = ref?.kind === 'ref' ? ctx.doc.objects.get(ref.n) : undefined;
  const subtype = pdfGet(obj?.value, 'Subtype');
  if (ctx.depth >= MAX_FORM_DEPTH || subtype?.kind !== 'name' || subtype.v !== 'Form') return;
  const data = pdfStream({ doc: ctx.doc, obj, budget: ctx.budget });
  const resources = pdfGet(obj?.value, 'Resources') ?? ctx.resources;
  if (!data) return;
  ctx.out.newline();
  pdfContentText({ ...ctx, resources, depth: ctx.depth + 1 }, data);
}

function operate(o: { ctx: ContentContext; st: State; op: string; args: PdfValue[] }): void {
  const { ctx, st, args } = o;
  const last = args[args.length - 1];
  switch (o.op) {
    case 'Tf':
      st.decode = fontFor(ctx, args[args.length - 2]);
      return;
    case 'Tj':
    case 'TJ':
      return show(ctx, st, last);
    case "'":
    case '"':
      ctx.out.newline();
      return show(ctx, st, last);
    case 'Td':
    case 'TD':
      return moveTo(ctx, st, (st.lineY ?? 0) + num(last));
    case 'Tm':
      return moveTo(ctx, st, num(last));
    case 'T*':
      return ctx.out.newline();
    case 'Do':
      return form(ctx, last);
  }
}

/**
 * Reads the text a content stream shows into `ctx.out`: Tj, TJ (a wide gap is a space), ' and ", a new line where
 * the text moves to another line, and form XObjects the page draws, four deep at most. Inline images are skipped.
 */
export function pdfContentText(ctx: ContentContext, data: Buffer): void {
  const s = data.toString('latin1');
  const lx = new PdfLexer(s);
  const st: State = { decode: winAnsi };
  let args: PdfValue[] = [];
  for (let t = lx.next(); t && !ctx.out.full; t = lx.next()) {
    if (t.kind !== 'word' || ['true', 'false', 'null'].includes(t.v)) {
      const v = valueOf(lx, t);
      if (v) args.push(v);
      if (args.length > MAX_OPERANDS) args = args.slice(-MAX_OPERANDS);
      continue;
    }
    if (t.v === 'ID') lx.pos = skipInlineImage(s, lx.pos);
    else operate({ ctx, st, op: t.v, args });
    args = [];
  }
}
