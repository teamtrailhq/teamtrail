import { isUtf8 } from 'node:buffer';
import { sniffImage } from '../criteria/screenshots';
import type { SourceKind } from './sourceKind';
import { zipDirectory } from './zipDirectory';

/** Names a text file may have; a name with no extension counts too. */
const TEXT_EXTENSIONS = new Set([
  'md',
  'markdown',
  'txt',
  'text',
  'csv',
  'tsv',
  'json',
  'vtt',
  'srt',
  'log',
  'html',
  'htm',
  'xml',
  'yaml',
  'yml',
]);

/** The parts of an Office file that say which one it is. */
const OFFICE: Array<[string, SourceKind]> = [
  ['word/document.xml', 'docx'],
  ['ppt/presentation.xml', 'pptx'],
  ['xl/workbook.xml', 'xlsx'],
];

function extensionOf(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

function officeKind(bytes: Buffer): SourceKind | undefined {
  const names = new Set((zipDirectory(bytes) ?? []).map((e) => e.name));
  return OFFICE.find(([part]) => names.has(part))?.[1];
}

/** An SVG drawing, whatever its name says: never shown as an image or read as text. */
function looksLikeSvg(bytes: Buffer): boolean {
  const head = bytes
    .subarray(0, 4096)
    .toString('utf8')
    .replace(/^\uFEFF/, '');
  return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE\s+svg|<svg[\s>])/i.test(head);
}

function textKind(bytes: Buffer, name: string): SourceKind | undefined {
  const ext = extensionOf(name);
  if (ext && !TEXT_EXTENSIONS.has(ext)) return undefined;
  if (bytes.includes(0) || !isUtf8(bytes) || looksLikeSvg(bytes)) return undefined;
  return 'text';
}

/**
 * What an upload is, by its bytes first: a PDF, a Word, PowerPoint or Excel file, a PNG, JPEG, GIF or WebP image,
 * or UTF-8 text with a text file's name (or none). Anything else, an SVG or another kind of zip included, is
 * undefined: refused.
 */
export function sniffSource(o: { bytes: Buffer; name: string }): SourceKind | undefined {
  const { bytes } = o;
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (bytes.subarray(0, 4).toString('latin1') === 'PK\u0003\u0004') return officeKind(bytes);
  if (sniffImage(bytes)) return 'image';
  return textKind(bytes, o.name);
}
