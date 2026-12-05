import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { TrailSource } from '../model/trailSource';
import { claimSourceId } from './claimSourceId';
import { extractText } from './extractText';
import { listSources } from './listSources';
import { sniffSource } from './sniffSource';
import { sourceFileName } from './sourceFileName';
import { SOURCE_LIMITS } from './sourceLimits';
import { sourceName } from './sourceName';
import { SourceRefusal } from './sourceRefusal';
import { sourcesDir } from './sourcesDir';

const MB = 1024 * 1024;

/**
 * Adds a file to a trail's sources: refused past the limits or when its bytes are none of the kinds Teamtrail reads
 * (PDF, Word, PowerPoint, Excel, text and markdown, images; never SVG or a program). The file is kept as dropped,
 * with the text Teamtrail read from it beside it, which is what `read_source` gives agents.
 */
export function addSourceFile(o: {
  root: string;
  mapId: string;
  name: string;
  bytes: Buffer;
  by: string;
}): TrailSource {
  const name = sourceName(o.name, 'file');
  const had = listSources(o.root, o.mapId);
  if (had.length >= SOURCE_LIMITS.count) throw new SourceRefusal(`A trail keeps up to ${SOURCE_LIMITS.count} sources.`);
  if (!o.bytes.length) throw new SourceRefusal(`${name} is empty.`);
  if (o.bytes.length > SOURCE_LIMITS.fileBytes)
    throw new SourceRefusal(`${name} is over ${SOURCE_LIMITS.fileBytes / MB} MB.`);
  const used = had.reduce((n, s) => n + (s.size ?? 0), 0);
  if (used + o.bytes.length > SOURCE_LIMITS.trailBytes)
    throw new SourceRefusal(`A trail's files can take up to ${SOURCE_LIMITS.trailBytes / MB} MB in all.`);
  const kind = sniffSource({ bytes: o.bytes, name });
  if (!kind)
    throw new SourceRefusal(`${name} isn't a file Teamtrail can read: PDF, Word, PowerPoint, Excel, text or markdown.`);
  const { text, note } = extractText({ bytes: o.bytes, kind });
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
    rmSync(path.join(dir, `${source.id}.json`), { force: true });
    throw e;
  }
  return source;
}
