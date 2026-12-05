import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { sourcesDir } from './sourcesDir';

/** Removes a source and its files; false when the trail has no such source. */
export function removeSource(root: string, mapId: string, id: string): boolean {
  if (!/^source-\d+$/.test(id)) return false;
  const dir = sourcesDir(root, mapId);
  let names: string[] = [];
  try {
    names = readdirSync(dir).filter((n) => n.startsWith(`${id}.`));
  } catch {
    return false;
  }
  if (!names.includes(`${id}.json`)) return false;
  // the record first, so a source half removed is gone from every list
  for (const n of [`${id}.json`, ...names.filter((n) => n !== `${id}.json`)])
    rmSync(path.join(dir, n), { force: true });
  return true;
}
