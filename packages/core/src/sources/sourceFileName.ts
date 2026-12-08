import type { SourceKind } from './sourceKind';

/** A source's own record and its text are kept as `<id>.json` and `<id>.text`: a dropped file never takes either. */
const RESERVED = new Set(['json', 'text']);

const KIND_EXT: Partial<Record<SourceKind, string>> = { pdf: 'pdf', docx: 'docx', pptx: 'pptx', xlsx: 'xlsx' };

/**
 * The name a source's file is kept under: its id and an extension from what its bytes are, the dropped name's own
 * extension only for text and images (`source-3.md`; `.json` and `.text` are the source's own files, so those are kept as `.txt`), never anything the name could steer outside the folder.
 */
export function sourceFileName(id: string, name: string, kind: SourceKind): string {
  const found = name.match(/\.([a-z0-9]{1,8})$/i)?.[1]?.toLowerCase();
  const own = found && !RESERVED.has(found) ? found : undefined;
  const ext = KIND_EXT[kind] ?? own ?? (kind === 'text' ? 'txt' : 'bin');
  return `${id}.${ext}`;
}
