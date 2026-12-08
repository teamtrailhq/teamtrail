import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureLocalDir } from '../lib/ensureLocalDir';
import type { TrailSource } from '../model/trailSource';
import { SOURCES_DIR, sourcesDir } from './sourcesDir';

/** The highest id a trail has given, kept beside its sources so a removed one's id is never given again. */
const LAST_ID = '.last-id';

/** Ids are plain counts: anything else (Infinity, 1e300, a number past what a count reaches) is not an id. */
const ID = /^\d{1,9}$/;

const idOf = (s: string | undefined) => (s !== undefined && ID.test(s) ? Number(s) : 0);

/** The highest `source-<n>` this folder has given: its high-water mark, or any file left under a higher one. */
function highest(dir: string): number {
  let n = 0;
  try {
    n = idOf(readFileSync(path.join(dir, LAST_ID), 'utf8').trim());
  } catch {
    // none given yet
  }
  for (const name of readdirSync(dir)) n = Math.max(n, idOf(name.match(/^source-(\d+)\./)?.[1]));
  return n;
}

/**
 * Raises the high-water mark, whole (a temp file renamed over it), and only as a help: the claim reads the files
 * too, so a mark that can't be written (a full disk, a folder in its place) never undoes a source already claimed.
 */
function markGiven(dir: string, n: number) {
  const temp = path.join(dir, `${LAST_ID}.${process.pid}.${Date.now()}.tmp`);
  try {
    writeFileSync(temp, String(Math.max(n, highest(dir))));
    renameSync(temp, path.join(dir, LAST_ID));
  } catch {
    rmSync(temp, { force: true });
  }
}

/**
 * Writes a new source's record under the next `source-<n>` never given in this trail, created exclusively so two
 * adds at once never share one; returns the record with its id. The folder is git-ignored first.
 */
export function claimSourceId(root: string, mapId: string, draft: Omit<TrailSource, 'id'>): TrailSource {
  ensureLocalDir(path.join(root, SOURCES_DIR));
  const dir = sourcesDir(root, mapId);
  mkdirSync(dir, { recursive: true });
  for (let n = highest(dir) + 1; ; n++) {
    const source: TrailSource = { id: `source-${n}`, ...draft };
    try {
      writeFileSync(path.join(dir, `${source.id}.json`), JSON.stringify(source, null, 2), { flag: 'wx' });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      continue;
    }
    // two adds at once may write the mark in either order: a claim reads the files too, so no id is reused
    markGiven(dir, n);
    return source;
  }
}
