import type { TrailSource } from '@teamtrail/core';
import { apiBase } from './apiBase';

type Reply = { source?: TrailSource; sources?: TrailSource[]; error?: string };

async function call(path: string, init?: RequestInit): Promise<Reply> {
  const res = await fetch(`${apiBase()}${path}`, init).catch(() => undefined);
  if (!res) throw new Error("The Lookout's server didn't answer.");
  const body = (await res.json().catch(() => ({}))) as Reply;
  if (res.status === 413) throw new Error('That file is too large.');
  if (!res.ok) throw new Error(body.error ?? `The server refused it (${res.status}).`);
  return body;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** A trail's sources (`/trail/sources`): what it starts from, files and links, kept with the trail on its machine. */
export const trailSources = {
  list: async (mapId: string) => (await call(`/trail/sources?mapId=${encodeURIComponent(mapId)}`)).sources ?? [],
  /** Sends a file as it is, its name in the address; the server reads what it is from its bytes. */
  addFile: async (mapId: string, file: File) => {
    const q = `mapId=${encodeURIComponent(mapId)}&name=${encodeURIComponent(file.name)}`;
    const init = { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file };
    return (await call(`/trail/sources/file?${q}`, init)).source!;
  },
  addLink: async (mapId: string, url: string) => (await call('/trail/sources/link', json({ mapId, url }))).source!,
  remove: async (mapId: string, id: string) => void (await call('/trail/sources/remove', json({ mapId, id }))),
};
