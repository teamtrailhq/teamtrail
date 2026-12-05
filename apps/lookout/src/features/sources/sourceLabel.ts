import type { SourceDraft } from './sourceDraft';

const KINDS: Record<string, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  doc: 'DOC',
  pptx: 'PPTX',
  xlsx: 'XLSX',
  md: 'MD',
  markdown: 'MD',
  txt: 'TXT',
  csv: 'CSV',
  vtt: 'VTT',
  srt: 'SRT',
  json: 'JSON',
  png: 'PNG',
  jpg: 'JPG',
  jpeg: 'JPG',
  webp: 'WEBP',
  gif: 'GIF',
};

const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

/** A file's tag: what the server read it as, else its extension, else FILE. */
function tagOf(name: string, kind?: string) {
  if (kind && kind !== 'text' && kind !== 'image') return kind.toUpperCase();
  const ext = name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? '';
  return KINDS[ext] ?? 'FILE';
}

/** A source's row: its kind as a short tag, its name and one line under it (size, the link's host, a note). */
export function sourceLabel(d: SourceDraft): { tag: string; name: string; meta: string } {
  const s = d.saved;
  const url = s?.url ?? d.url;
  if (url) return { tag: 'LINK', name: s?.name ?? url, meta: hostOf(url) };
  const name = s?.name ?? d.file?.name ?? 'file';
  const bytes = s?.size ?? d.file?.size ?? 0;
  return { tag: tagOf(name, s?.kind), name, meta: [size(bytes), s?.note].filter(Boolean).join(' · ') };
}
