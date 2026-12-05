import type { PdfDoc } from './pdfDoc';
import { pdfGet } from './pdfGet';
import { pdfResolve } from './pdfResolve';
import type { PdfValue } from './pdfValue';

/** One page: its content streams (references, in order) and its resources, inherited ones included. */
export type PdfPage = { contents: PdfValue[]; resources?: PdfValue };

const MAX_PAGES = 5000;
const MAX_TREE_DEPTH = 64;

function isType(v: PdfValue | undefined, type: string): boolean {
  const t = pdfGet(v, 'Type');
  return t?.kind === 'name' && t.v === type;
}

function catalogOf(doc: PdfDoc): PdfValue | undefined {
  for (const trailer of [...doc.trailers].reverse()) {
    const root = pdfResolve(doc, pdfGet(trailer, 'Root'));
    if (root?.kind === 'dict') return root;
  }
  return [...doc.objects.values()].map((o) => o.value).find((v) => isType(v, 'Catalog'));
}

type Visit = { node: PdfValue | undefined; resources?: PdfValue; depth: number };

function leaf(doc: PdfDoc, node: PdfValue, resources?: PdfValue): PdfPage {
  const contents = pdfGet(node, 'Contents');
  const list = contents?.kind === 'arr' ? contents.items : [contents];
  const resolved = pdfResolve(doc, contents);
  const streams = resolved?.kind === 'arr' && contents?.kind === 'ref' ? resolved.items : list;
  return { contents: streams.filter((v): v is PdfValue => v !== undefined), resources };
}

/**
 * The pages in reading order, walking the page tree from the catalog, each node once. Undefined when there is no
 * page tree to walk; the caller then reads every content stream it can find instead.
 */
export function pdfPages(doc: PdfDoc): PdfPage[] | undefined {
  const root = pdfResolve(doc, pdfGet(catalogOf(doc), 'Pages'));
  if (root?.kind !== 'dict') return undefined;
  const pages: PdfPage[] = [];
  const seen = new Set<PdfValue>();
  const stack: Visit[] = [{ node: root, depth: 0 }];
  while (stack.length > 0 && pages.length < MAX_PAGES) {
    const { node, resources: inherited, depth } = stack.pop() as Visit;
    if (node?.kind !== 'dict' || seen.has(node) || depth > MAX_TREE_DEPTH) continue;
    seen.add(node);
    const resources = pdfGet(node, 'Resources') ?? inherited;
    const kids = pdfResolve(doc, pdfGet(node, 'Kids'));
    if (kids?.kind !== 'arr') {
      pages.push(leaf(doc, node, resources));
      continue;
    }
    for (const kid of [...kids.items].reverse())
      stack.push({ node: pdfResolve(doc, kid), resources, depth: depth + 1 });
  }
  return pages.length > 0 ? pages : undefined;
}
