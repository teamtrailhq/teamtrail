import { docxText } from './docxText';
import { normaliseText } from './normaliseText';
import { pdfText } from './pdfText';
import { pptxText } from './pptxText';
import type { SourceKind } from './sourceKind';
import { xlsxText } from './xlsxText';
import { readZip } from './zipEntries';

type Read = { text: string; note?: string };

/** Fewer readable characters than this means the file's text couldn't be read. */
const MIN_CHARS = 20;

const LABEL: Record<SourceKind, string> = {
  pdf: 'PDF (it may be scanned images)',
  docx: 'Word document',
  pptx: 'presentation',
  xlsx: 'spreadsheet',
  text: 'file',
  image: 'image',
};

function readKind(bytes: Buffer, kind: SourceKind): Read {
  switch (kind) {
    case 'text':
      return { text: bytes.toString('utf8').replace(/^\uFEFF/, '') };
    case 'image':
      return { text: '', note: 'An image: no text to read.' };
    case 'pdf':
      return pdfText(bytes);
    case 'docx': {
      const xml = readZip(bytes, (n) => n === 'word/document.xml').get('word/document.xml');
      return { text: xml ? docxText(xml.toString('utf8')) : '' };
    }
    case 'pptx':
      return { text: pptxText(bytes) };
    case 'xlsx':
      return { text: xlsxText(bytes) };
    default: {
      const never: never = kind;
      return never;
    }
  }
}

function safeRead(bytes: Buffer, kind: SourceKind): Read {
  try {
    return readKind(bytes, kind);
  } catch {
    return { text: '' };
  }
}

/**
 * The plain text of an upload of a known kind, for agents to read: tidied, at most two million characters, with a
 * note when it was cut or when little or nothing could be read. Never throws, whatever the bytes.
 */
export function extractText(o: { bytes: Buffer; kind: SourceKind }): { text: string; note?: string } {
  const read = safeRead(o.bytes, o.kind);
  const { text, cut } = normaliseText(read.text);
  const sparse =
    o.kind !== 'image' && o.kind !== 'text' && text.replace(/\s+|^## (Page|Slide|Sheet).*$/gm, '').length < MIN_CHARS;
  const notes = [read.note];
  if (sparse && !read.note) notes.push(`No text could be read from this ${LABEL[o.kind]}.`);
  if (cut) notes.push('The text was cut at two million characters.');
  const note = notes.filter(Boolean).join(' ');
  return note ? { text, note } : { text };
}
