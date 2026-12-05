/** One file in a zip's central directory, with where its data starts. */
export type ZipEntry = {
  name: string;
  method: number;
  encrypted: boolean;
  compressedSize: number;
  size: number;
  dataStart: number;
};

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
/** At most this many entries: a zip with more is refused whole. */
export const MAX_ZIP_ENTRIES = 2000;

function findEnd(b: Buffer): number {
  const lowest = Math.max(0, b.length - 22 - 0xffff);
  for (let i = b.length - 22; i >= lowest; i--) if (b.readUInt32LE(i) === EOCD) return i;
  return -1;
}

/** A plain name: forward slashes, no leading slash, no control characters. */
function plainName(raw: string): string {
  return raw
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('')
    .filter((ch) => ch.charCodeAt(0) >= 0x20)
    .join('');
}

function entryAt(b: Buffer, p: number): { entry: ZipEntry; next: number } | undefined {
  if (p + 46 > b.length || b.readUInt32LE(p) !== CENTRAL) return undefined;
  const flags = b.readUInt16LE(p + 8);
  const nameLen = b.readUInt16LE(p + 28);
  const next = p + 46 + nameLen + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  const local = b.readUInt32LE(p + 42);
  if (next > b.length || local + 30 > b.length || b.readUInt32LE(local) !== LOCAL) return undefined;
  const nameBytes = b.subarray(p + 46, p + 46 + nameLen);
  const name = plainName(nameBytes.toString(flags & 0x800 ? 'utf8' : 'latin1'));
  const dataStart = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
  const compressedSize = b.readUInt32LE(p + 20);
  if (dataStart + compressedSize > b.length) return undefined;
  const entry: ZipEntry = {
    name,
    method: b.readUInt16LE(p + 10),
    encrypted: (flags & 1) === 1,
    compressedSize,
    size: b.readUInt32LE(p + 24),
    dataStart,
  };
  return { entry, next };
}

/**
 * The entries of a zip, from its central directory, each checked against its local header. Undefined for anything
 * that isn't a well-formed zip this reader takes: no end record, ZIP64, more than MAX_ZIP_ENTRIES, a record out of
 * bounds. Never throws.
 */
export function zipDirectory(b: Buffer): ZipEntry[] | undefined {
  try {
    if (b.length < 22) return undefined;
    const end = findEnd(b);
    if (end < 0) return undefined;
    const count = b.readUInt16LE(end + 10);
    const offset = b.readUInt32LE(end + 16);
    if (count === 0xffff || offset === 0xffffffff || count > MAX_ZIP_ENTRIES) return undefined;
    const entries: ZipEntry[] = [];
    let p = offset;
    for (let i = 0; i < count; i++) {
      const read = entryAt(b, p);
      if (!read) return undefined;
      entries.push(read.entry);
      p = read.next;
    }
    return entries;
  } catch {
    return undefined;
  }
}
