import type { TrailSource } from '../model/trailSource';
import { webUrl } from '../model/webUrl';
import { claimSourceId } from './claimSourceId';
import { listSources } from './listSources';
import { SOURCE_LIMITS } from './sourceLimits';
import { sourceName } from './sourceName';
import { SourceRefusal } from './sourceRefusal';

/**
 * Adds a link to a trail's sources: an http(s) address only. Teamtrail never opens it; the agent framing the trail
 * does, with its own access (its Linear or GitHub connection, the web).
 */
export function addSourceLink(o: {
  root: string;
  mapId: string;
  url: string;
  title?: string;
  by: string;
}): TrailSource {
  const url = o.url.trim();
  if (url.length > SOURCE_LIMITS.urlChars || !webUrl(url))
    throw new SourceRefusal('A link must be an http or https address.');
  const had = listSources(o.root, o.mapId);
  if (had.length >= SOURCE_LIMITS.count) throw new SourceRefusal(`A trail keeps up to ${SOURCE_LIMITS.count} sources.`);
  if (had.some((s) => s.url === url)) throw new SourceRefusal('That link is already a source.');
  return claimSourceId(o.root, o.mapId, {
    kind: 'link',
    name: sourceName(o.title ?? '', url.slice(0, SOURCE_LIMITS.nameChars)),
    url,
    addedAt: new Date().toISOString(),
    by: o.by,
  });
}
