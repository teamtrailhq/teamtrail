import { pdfContentText, type ContentContext } from './pdfContentText';
import type { PdfDoc } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { pdfObjStreams } from './pdfObjStreams';
import { pdfPages, type PdfPage } from './pdfPages';
import { pdfScan } from './pdfScan';
import { pdfStream } from './pdfStream';
import type { PdfValue } from './pdfValue';
import { TextOut } from './textOut';

/** All streams of one PDF decode to at most this; the text read stops at TEXT_LIMIT characters. */
const PDF_BUDGET_BYTES = 80 * 1024 * 1024;
const TEXT_LIMIT = 2_500_000;

function streamData(ctx: ContentContext, ref: PdfValue): Buffer | undefined {
  const obj = ref.kind === 'ref' ? ctx.doc.objects.get(ref.n) : undefined;
  return pdfStream({ doc: ctx.doc, obj, budget: ctx.budget });
}

function readPages(ctx: ContentContext, pages: PdfPage[]): void {
  pages.forEach((page, i) => {
    if (ctx.out.full) return;
    if (i > 0) ctx.out.text('\n\n');
    ctx.out.text(`## Page ${i + 1}\n\n`);
    const data = page.contents.map((ref) => streamData(ctx, ref)).filter((d): d is Buffer => d !== undefined);
    if (data.length > 0)
      pdfContentText({ ...ctx, resources: page.resources }, Buffer.concat(data.flatMap((d) => [d, Buffer.from('\n')])));
  });
}

/** Without a page tree: every stream that isn't an image, a font or other typed data, in the file's order. */
function readLooseStreams(ctx: ContentContext): void {
  for (const obj of ctx.doc.objects.values()) {
    const typed = pdfGet(obj.value, 'Type') ?? pdfGet(obj.value, 'Subtype') ?? pdfGet(obj.value, 'Length1');
    if (!obj.stream || typed || ctx.out.full) continue;
    const data = pdfStream({ doc: ctx.doc, obj, budget: ctx.budget });
    if (data) pdfContentText(ctx, data);
    ctx.out.newline();
  }
}

const encrypted = (doc: PdfDoc) => doc.trailers.some((t) => pdfGet(t, 'Encrypt') !== undefined);

/**
 * Best-effort text of a PDF, without dependencies: `## Page N` and the text each page shows, in the page tree's
 * order (every content stream in the file's order when there is no tree). Bounded: 80 MB of decoded streams, 2.5
 * million characters. An encrypted PDF gives no text and says so.
 */
export function pdfText(bytes: Buffer): { text: string; note?: string } {
  const doc = pdfScan(bytes);
  if (encrypted(doc)) return { text: '', note: 'This PDF is encrypted: no text could be read.' };
  const budget = { left: PDF_BUDGET_BYTES };
  pdfObjStreams(doc, budget);
  const ctx: ContentContext = {
    doc,
    resources: undefined,
    budget,
    fonts: new Map(),
    out: new TextOut(TEXT_LIMIT),
    depth: 0,
  };
  const pages = pdfPages(doc);
  if (pages) readPages(ctx, pages);
  else readLooseStreams(ctx);
  return { text: ctx.out.toString() };
}
