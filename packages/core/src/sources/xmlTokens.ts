import { decodeXml } from './decodeXml';

/** One piece of an XML document: a tag (with its attributes as written) or decoded text between tags. */
export type XmlToken =
  | { kind: 'open'; name: string; attrs: string }
  | { kind: 'close'; name: string }
  | { kind: 'self'; name: string; attrs: string }
  | { kind: 'text'; text: string };

function tagToken(inner: string): XmlToken | undefined {
  if (inner.startsWith('?') || inner.startsWith('!')) return undefined;
  if (inner.startsWith('/')) return { kind: 'close', name: inner.slice(1).trim() };
  const selfClosing = inner.endsWith('/');
  const body = selfClosing ? inner.slice(0, -1) : inner;
  const space = body.search(/\s/);
  const name = space < 0 ? body : body.slice(0, space);
  const attrs = space < 0 ? '' : body.slice(space);
  return selfClosing ? { kind: 'self', name, attrs } : { kind: 'open', name, attrs };
}

/** Where a markup construct starting at `at` ends (just past it), and the CDATA text it holds, if any. */
function markupEnd(xml: string, at: number): { end: number; cdata?: string } {
  if (xml.startsWith('<![CDATA[', at)) {
    const close = xml.indexOf(']]>', at);
    if (close < 0) return { end: xml.length };
    return { end: close + 3, cdata: xml.slice(at + 9, close) };
  }
  if (xml.startsWith('<!--', at)) {
    const close = xml.indexOf('-->', at);
    return { end: close < 0 ? xml.length : close + 3 };
  }
  const close = xml.indexOf('>', at);
  return { end: close < 0 ? xml.length : close + 1 };
}

/**
 * The tags and text of an XML document in one linear pass, for pulling text out of Office files. Not a validating
 * parser: comments, processing instructions and doctypes are skipped, CDATA is read as text, an unclosed tag ends it.
 */
export function* xmlTokens(xml: string): Generator<XmlToken> {
  let i = 0;
  while (i < xml.length) {
    const lt = xml.indexOf('<', i);
    const textEnd = lt < 0 ? xml.length : lt;
    if (textEnd > i) yield { kind: 'text', text: decodeXml(xml.slice(i, textEnd)) };
    if (lt < 0) return;
    const { end, cdata } = markupEnd(xml, lt);
    if (cdata !== undefined) yield { kind: 'text', text: cdata };
    const isTag = cdata === undefined && xml[end - 1] === '>' && !xml.startsWith('<!--', lt);
    const tag = isTag ? tagToken(xml.slice(lt + 1, end - 1)) : undefined;
    if (tag) yield tag;
    i = end;
  }
}
