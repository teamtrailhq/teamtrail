import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { TrailSource } from '../model/trailSource';
import { listSources } from './listSources';
import { sourcesDir } from './sourcesDir';

/** How much text one read gives: about ten pages. */
export const SOURCE_PAGE_CHARS = 40_000;

export interface SourceText {
  source: TrailSource;
  /** This part of the text, from `offset`. */
  text: string;
  offset: number;
  total: number;
  /** Where the next part starts, when there is more. */
  next?: number;
  /** The file as dropped, on this machine. */
  file?: string;
}

/** Part of a source's text (a file's, as Teamtrail read it); undefined when the trail has no such source. */
export function readSourceText(o: {
  root: string;
  mapId: string;
  id: string;
  offset?: number;
}): SourceText | undefined {
  const source = listSources(o.root, o.mapId).find((s) => s.id === o.id);
  if (!source) return undefined;
  const dir = sourcesDir(o.root, o.mapId);
  let all = '';
  try {
    all = readFileSync(path.join(dir, `${source.id}.text`), 'utf8');
  } catch {
    // a link, or a file whose text is missing: nothing to give
  }
  const offset = Math.max(0, Math.min(Math.floor(o.offset ?? 0), all.length));
  const end = Math.min(all.length, offset + SOURCE_PAGE_CHARS);
  const kept = readdirSync(dir).find((n) => n.startsWith(`${source.id}.`) && !/\.(json|text)$/.test(n));
  return {
    source,
    text: all.slice(offset, end),
    offset,
    total: all.length,
    ...(end < all.length ? { next: end } : {}),
    ...(kept ? { file: path.join(dir, kept) } : {}),
  };
}
