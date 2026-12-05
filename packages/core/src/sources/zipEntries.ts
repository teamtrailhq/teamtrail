import { inflateRawSync } from 'node:zlib';
import { zipDirectory, type ZipEntry } from './zipDirectory';

/** Each entry inflates to at most this, and all the wanted entries together to at most TOTAL. */
export const MAX_ZIP_ENTRY_BYTES = 20 * 1024 * 1024;
const MAX_ZIP_TOTAL_BYTES = 50 * 1024 * 1024;

function inflated(b: Buffer, e: ZipEntry, room: number): Buffer | undefined {
  const data = b.subarray(e.dataStart, e.dataStart + e.compressedSize);
  const limit = Math.min(MAX_ZIP_ENTRY_BYTES, room);
  if (e.method === 0) return data.length <= limit ? Buffer.from(data) : undefined;
  if (e.method !== 8) return undefined;
  try {
    return inflateRawSync(data, { maxOutputLength: Math.max(1, limit) });
  } catch {
    return undefined;
  }
}

/**
 * The wanted entries of a zip, by name: stored and deflated ones only, never an encrypted one. An entry that would
 * inflate past 20 MB, or past 50 MB with the ones before it, is left out. A zip that can't be read gives an empty
 * map. Nothing is written anywhere and nothing throws.
 */
export function readZip(bytes: Buffer, want: (name: string) => boolean): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  const entries = zipDirectory(bytes);
  if (!entries) return out;
  let room = MAX_ZIP_TOTAL_BYTES;
  for (const e of entries) {
    if (e.encrypted || out.has(e.name) || !want(e.name)) continue;
    const data = inflated(bytes, e, room);
    if (!data) continue;
    room -= data.length;
    out.set(e.name, data);
  }
  return out;
}
