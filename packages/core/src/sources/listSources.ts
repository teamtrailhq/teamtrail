import { readdirSync } from 'node:fs';
import path from 'node:path';
import { readJsonFile } from '../lib/jsonFile';
import type { TrailSource } from '../model/trailSource';
import { sourcesDir } from './sourcesDir';

const numberOf = (id: string) => Number(id.match(/^source-(\d+)$/)?.[1] ?? 0);

/** A trail's sources, in the order they were added. */
export function listSources(root: string, mapId: string): TrailSource[] {
  const dir = sourcesDir(root, mapId);
  let names: string[] = [];
  try {
    names = readdirSync(dir).filter((n) => /^source-\d+\.json$/.test(n));
  } catch {
    return [];
  }
  return names
    .map((n) => readJsonFile<TrailSource>(path.join(dir, n)))
    .filter((s): s is TrailSource => !!s && typeof s.id === 'string' && typeof s.name === 'string')
    .sort((a, b) => numberOf(a.id) - numberOf(b.id));
}
