import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { TrailSource } from '../model/trailSource';
import { claimSourceId } from './claimSourceId';
import { extractHere } from './extractHere';
import { listSources } from './listSources';
import { sniffSource } from './sniffSource';
import type { SourceExtract } from './sourceExtract';
import { sourceFileName } from './sourceFileName';
import { SOURCE_LIMITS } from './sourceLimits';
import { sourceName } from './sourceName';
import { SourceRefusal } from './sourceRefusal';
import { sourcesDir } from './sourcesDir';

const MB = 1024 * 1024;

const bytesOf = (root: string, mapId: string) => listSources(root, mapId).reduce((n, s) => n + (s.size ?? 0), 0);

/** Removes every file kept under a source's id, its record first, so a half-added source is in no list. */
function dropFiles(dir: string, id: string) {
  rmSync(path.join(dir, `${id}.json`), { force: true });
  for (const n of readdirSync(dir)) if (n.startsWith(`${id}.`)) rmSync(path.join(dir, n), { force: true });
}

/** Refuses a file the trail or the project has no room for. */
function checkRoom(o: { root: string; mapId: string; bytes: Buffer; trails?: string[] }) {
  const had = listSources(o.root, o.mapId);
  if (had.length >= SOURCE_LIMITS.count) throw new SourceRefusal(`A trail keeps up to ${SOURCE_LIMITS.count} sources.`);
  const used = had.reduce((n, s) => n + (s.size ?? 0), 0);
  if (used + o.bytes.length > SOURCE_LIMITS.trailBytes)
    throw new SourceRefusal(`A trail's files can take up to ${SOURCE_LIMITS.trailBytes / MB} MB in all.`);
  const others = (o.trails ?? []).filter((t) => t !== o.mapId).reduce((n, t) => n + bytesOf(o.root, t), 0);
  if (others + used + o.bytes.length > SOURCE_LIMITS.projectBytes)
    throw new SourceRefusal(
      `A project's trails can keep up to ${SOURCE_LIMITS.projectBytes / MB / 1024} GB of files in all. Remove some from other trails first.`,
    );
}

/**
 * Adds a file to a trail's sources: refused past the limits or when its bytes are none of the kinds Teamtrail reads
 * (PDF, Word, PowerPoint, Excel, text and markdown, images; never SVG or a program). The file is kept as dropped,
 * with the text Teamtrail read from it beside it, which is what `read_source` gives agents. `trails` are the project's
 * other trails, whose files count toward the project's limit; `extract` reads the text (here, unless the server
 * reads it off its event loop).
 */
export async function addSourceFile(o: {
  root: string;
  mapId: string;
  name: string;
  bytes: Buffer;
  by: string;
  trails?: string[];
  extract?: SourceExtract;
}): Promise<TrailSource> {
  const name = sourceName(o.name, 'file');
  if (!o.bytes.length) throw new SourceRefusal(`${name} is empty.`);
  if (o.bytes.length > SOURCE_LIMITS.fileBytes)
    throw new SourceRefusal(`${name} is over ${SOURCE_LIMITS.fileBytes / MB} MB.`);
  checkRoom(o);
  const kind = sniffSource({ bytes: o.bytes, name });
  if (!kind)
    throw new SourceRefusal(`${name} isn't a file Teamtrail can read: PDF, Word, PowerPoint, Excel, text or markdown.`);
  const { text, note } = await (o.extract ?? extractHere)({ bytes: o.bytes, kind });
  // read again after the text: another add may have taken the room meanwhile
  checkRoom(o);
  const source = claimSourceId(o.root, o.mapId, {
    kind,
    name,
    size: o.bytes.length,
    chars: text.length,
    ...(note ? { note } : {}),
    addedAt: new Date().toISOString(),
    by: o.by,
  });
  const dir = sourcesDir(o.root, o.mapId);
  try {
    writeFileSync(path.join(dir, sourceFileName(source.id, name, kind)), o.bytes, { flag: 'wx' });
    writeFileSync(path.join(dir, `${source.id}.text`), text, { flag: 'wx' });
  } catch (e) {
    dropFiles(dir, source.id);
    throw e;
  }
  return source;
}
