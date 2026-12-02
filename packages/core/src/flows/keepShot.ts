import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { MAX_SCREENSHOT_BYTES, sniffImage } from '../criteria/screenshots';
import type { AttemptScreenshot } from '../model/screenshot';

/**
 * The screenshot Teamtrail took at the end of a flow, recorded with its hash so the Lookout shows it only while the
 * file is still what Teamtrail wrote. Undefined when there is none, or it isn't a PNG within the size limit.
 */
export function keepShot(root: string, rel: string, criterion: string): AttemptScreenshot | undefined {
  const file = path.join(root, rel);
  const st = lstatSync(file, { throwIfNoEntry: false });
  if (!st?.isFile() || st.size > MAX_SCREENSHOT_BYTES) return undefined;
  const bytes = readFileSync(file);
  const type = sniffImage(bytes);
  if (type !== 'image/png') return undefined;
  const sha256 = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  return { criterion, from: 'teamtrail', file: rel, type, bytes: bytes.length, sha256, by: 'teamtrail' };
}
