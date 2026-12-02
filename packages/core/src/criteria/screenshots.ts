import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureLocalDir } from '../lib/ensureLocalDir';
import type { AttemptScreenshot, ScreenshotType } from '../model/screenshot';
import { EVIDENCE_DIR, evidencePaths } from '../verification/evidenceStore';
import type { CriterionEvidence } from './criteria';

export const SCREENSHOT_PREFIX = 'screenshot:';
/** At most this many per attempt, each at most this large. */
export const MAX_SCREENSHOTS = 10;
export const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;

const EXT: Record<ScreenshotType, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** The format by its first bytes, never by its name. */
export function sniffImage(b: Buffer): ScreenshotType | undefined {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP')
    return 'image/webp';
  if (/^GIF8[79]a$/.test(b.subarray(0, 6).toString('latin1'))) return 'image/gif';
  return undefined;
}

/** A plain repo-relative path: no absolute path, no `..`, no control characters. */
const plainRel = (p: string) =>
  !!p &&
  !path.isAbsolute(p) &&
  ![...p].some((ch) => ch.charCodeAt(0) < 0x20) &&
  !p.split(/[\\/]/).includes('..') &&
  p.length <= 300;

/** The named file's bytes, when it is a regular file inside the repo reached without a symbolic link. */
function readInside(repoRoot: string, rel: string): Buffer | string {
  if (!plainRel(rel)) return 'not a plain path inside the repo';
  let real: string;
  try {
    const base = realpathSync(repoRoot);
    real = realpathSync(path.join(repoRoot, rel));
    if (real !== path.join(base, path.normalize(rel))) return 'reached through a symbolic link';
  } catch {
    return 'not found';
  }
  const st = lstatSync(real);
  if (!st.isFile()) return 'not a file';
  if (st.size > MAX_SCREENSHOT_BYTES) return `larger than ${MAX_SCREENSHOT_BYTES / 1024 / 1024} MB`;
  return readFileSync(real);
}

/**
 * Copies the screenshots the agent named as evidence (`screenshot:<path>`) from where its work is into the
 * attempt's evidence: a raster image (by its bytes), inside the repo, at most 4 MB, ten per attempt. Each one that
 * can't be kept says why. Grading is unchanged: a screenshot is the agent's word.
 */
export function collectScreenshots(o: {
  root: string;
  repoRoot: string;
  mapId: string;
  ticketId: string;
  attemptId: string;
  evidence?: CriterionEvidence[];
}): AttemptScreenshot[] {
  const named = (o.evidence ?? [])
    .filter((e) => e.evidence.trim().startsWith(SCREENSHOT_PREFIX) && /^AC-\d+$/.test(e.id))
    .filter((e, i, all) => all.findIndex((x) => x.id === e.id) === i)
    .slice(0, MAX_SCREENSHOTS);
  return named.map((e): AttemptScreenshot => {
    const from = e.evidence.trim().slice(SCREENSHOT_PREFIX.length).trim();
    const read = readInside(o.repoRoot, from);
    if (typeof read === 'string') return { criterion: e.id, from, problem: read };
    const type = sniffImage(read);
    if (!type) return { criterion: e.id, from, problem: 'not a PNG, JPEG, WebP or GIF' };
    const file = `${evidencePaths.logs(o.mapId, o.ticketId, o.attemptId)}/shots/${e.id}.${EXT[type]}`;
    ensureLocalDir(path.join(o.root, EVIDENCE_DIR));
    mkdirSync(path.dirname(path.join(o.root, file)), { recursive: true });
    writeFileSync(path.join(o.root, file), read, { flag: 'wx' });
    const sha256 = `sha256:${createHash('sha256').update(read).digest('hex')}`;
    return { criterion: e.id, from, file, type, bytes: read.length, sha256 };
  });
}
