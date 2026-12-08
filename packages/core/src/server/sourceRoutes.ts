import type { IncomingMessage, ServerResponse } from 'node:http';
import { addSourceFile } from '../sources/addSourceFile';
import { addSourceLink } from '../sources/addSourceLink';
import { listSources } from '../sources/listSources';
import { removeSource } from '../sources/removeSource';
import { SOURCE_LIMITS } from '../sources/sourceLimits';
import { SourceRefusal } from '../sources/sourceRefusal';
import { BadRequest, readBody, readJson, sendJson } from './http';
import type { RouteContext } from './routeContext';

/** The project's trails, read through the tracker. */
async function trailIds(ctx: RouteContext): Promise<string[]> {
  return (await (await ctx.active()).listMaps()).map((m) => m.id);
}

/** The trail named: a source is only ever added to a trail that exists. */
async function trailOf(ctx: RouteContext, mapId: unknown, trails?: string[]): Promise<string> {
  if (typeof mapId !== 'string' || !mapId) throw new BadRequest('"mapId" is required');
  if (!(trails ?? (await trailIds(ctx))).includes(mapId)) throw new BadRequest('no such trail');
  return mapId;
}

/** Answers a refusal (over a limit, a kind Teamtrail can't read) with 422 and its words. */
function refused(res: ServerResponse, e: unknown): true {
  if (!(e instanceof SourceRefusal)) throw e;
  sendJson(res, 422, { error: e.message });
  return true;
}

/**
 * `/trail/sources` routes: a trail's sources (what it starts from: files and links), add a file (the raw body, its
 * name in `?name=`), add a link, remove one. Kept on this machine with the trail, never committed; agents read them
 * with `trail_sources` and `read_source`.
 */
export async function handleSources(ctx: RouteContext, req: IncomingMessage, res: ServerResponse, url: URL) {
  const p = url.pathname;
  if (!p.startsWith('/trail/sources')) return false;
  if (p === '/trail/sources' && req.method === 'GET') {
    const mapId = await trailOf(ctx, url.searchParams.get('mapId'));
    sendJson(res, 200, { sources: listSources(ctx.root, mapId), limits: SOURCE_LIMITS });
    return true;
  }
  if (p === '/trail/sources/file' && req.method === 'POST') {
    const trails = await trailIds(ctx);
    const mapId = await trailOf(ctx, url.searchParams.get('mapId'), trails);
    const bytes = await readBody(req, SOURCE_LIMITS.fileBytes, 'file too large');
    try {
      const source = await addSourceFile({
        root: ctx.root,
        mapId,
        name: url.searchParams.get('name') ?? '',
        bytes,
        by: 'lookout',
        trails,
        extract: ctx.extractSource,
      });
      return (sendJson(res, 200, { source }), true);
    } catch (e) {
      return refused(res, e);
    }
  }
  if (p === '/trail/sources/link' && req.method === 'POST') {
    const b = await readJson<{ mapId?: string; url?: unknown; title?: unknown }>(req);
    const mapId = await trailOf(ctx, b.mapId);
    if (typeof b.url !== 'string') throw new BadRequest('"url" is required');
    const title = typeof b.title === 'string' ? b.title : undefined;
    try {
      return (
        sendJson(res, 200, { source: addSourceLink({ root: ctx.root, mapId, url: b.url, title, by: 'lookout' }) }),
        true
      );
    } catch (e) {
      return refused(res, e);
    }
  }
  if (p === '/trail/sources/remove' && req.method === 'POST') {
    const b = await readJson<{ mapId?: string; id?: unknown }>(req);
    const mapId = await trailOf(ctx, b.mapId);
    if (typeof b.id !== 'string') throw new BadRequest('"id" is required');
    const removed = removeSource(ctx.root, mapId, b.id);
    sendJson(res, removed ? 200 : 404, removed ? { removed: b.id } : { error: 'no such source' });
    return true;
  }
  return false;
}
