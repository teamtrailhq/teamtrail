import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureLocalDir } from '../lib/ensureLocalDir';
import type { TrailSource } from '../model/trailSource';
import { listSources } from './listSources';
import { SOURCES_DIR, sourcesDir } from './sourcesDir';

/**
 * Writes a new source's record under the next free `source-<n>`, created exclusively so two adds at once never share
 * one; returns the record with its id. The folder is git-ignored first.
 */
export function claimSourceId(root: string, mapId: string, draft: Omit<TrailSource, 'id'>): TrailSource {
  ensureLocalDir(path.join(root, SOURCES_DIR));
  const dir = sourcesDir(root, mapId);
  mkdirSync(dir, { recursive: true });
  let n = Math.max(0, ...listSources(root, mapId).map((s) => Number(s.id.slice('source-'.length)) || 0)) + 1;
  for (;;) {
    const source: TrailSource = { id: `source-${n}`, ...draft };
    try {
      writeFileSync(path.join(dir, `${source.id}.json`), JSON.stringify(source, null, 2), { flag: 'wx' });
      return source;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      n++;
    }
  }
}
