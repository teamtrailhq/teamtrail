import type { SourceKind } from './sourceKind';

const KIND_EXT: Partial<Record<SourceKind, string>> = { pdf: 'pdf', docx: 'docx', pptx: 'pptx', xlsx: 'xlsx' };

/**
 * The name a source's file is kept under: its id and an extension from what its bytes are, the dropped name's own
 * extension only for text and images (`source-3.md`), never anything the name could steer outside the folder.
 */
export function sourceFileName(id: string, name: string, kind: SourceKind): string {
  const own = name.match(/\.([a-z0-9]{1,8})$/i)?.[1]?.toLowerCase();
  const ext = KIND_EXT[kind] ?? own ?? (kind === 'text' ? 'txt' : 'bin');
  return `${id}.${ext}`;
}
