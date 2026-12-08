import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureLocalDir } from '../lib/ensureLocalDir';
import type { TrailSource } from '../model/trailSource';
import { SOURCES_DIR, sourcesDir } from './sourcesDir';

/** The highest id a trail has given, kept beside its sources so a removed one's id is never given again. */
const LAST_ID = '.last-id';

/** The highest `source-<n>` this folder has given: its high-water mark, or any file left under a higher one. */
function highest(dir: string): number {
  let n = 0;
  try {
    n = Number(readFileSync(path.join(dir, LAST_ID), 'utf8').trim()) || 0;
  } catch {
    // none given yet
  }
  for (const name of readdirSync(dir)) n = Math.max(n, Number(name.match(/^source-(\d+)\./)?.[1] ?? 0));
  return n;
}

/**
 * Writes a new source's record under the next `source-<n>` never given in this trail, created exclusively so two
 * adds at once never share one; returns the record with its id. The folder is git-ignored first.
 */
export function claimSourceId(root: string, mapId: string, draft: Omit<TrailSource, 'id'>): TrailSource {
  ensureLocalDir(path.join(root, SOURCES_DIR));
  const dir = sourcesDir(root, mapId);
  mkdirSync(dir, { recursive: true });
  let n = highest(dir) + 1;
  for (;;) {
    const source: TrailSource = { id: `source-${n}`, ...draft };
    try {
      writeFileSync(path.join(dir, `${source.id}.json`), JSON.stringify(source, null, 2), { flag: 'wx' });
      // two adds at once may write the mark in either order: a claim reads the files too, so no id is reused
      writeFileSync(path.join(dir, LAST_ID), String(Math.max(n, highest(dir))));
      return source;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      n++;
    }
  }
}
