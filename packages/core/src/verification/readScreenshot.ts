import { realpathSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { MAX_SCREENSHOT_BYTES, sniffImage } from '../criteria/screenshots';
import type { ScreenshotType } from '../model/screenshot';
import { EVIDENCE_DIR } from './evidenceStore';

/**
 * Only the screenshots Teamtrail keeps with an attempt: the agent's, copied by collectScreenshots
 * (`shots/AC-<n>.<ext>`), and the ones it took walking a user flow (`shots/flow-AC-<n>.png`, flows/keepShot.ts).
 */
const SHOT = /^\.evidence\/[^/]+\/[^/]+\/A-\d+\/shots\/(?:flow-)?AC-\d+\.(png|jpg|webp|gif)$/;

/**
 * A screenshot kept with an attempt, for the Lookout: its type, read from its bytes again, and the bytes as base64,
 * which the page shows as a `data:` image. Nothing outside the evidence folder, and nothing that isn't one.
 */
export function readScreenshot(root: string, rel: string): { type: ScreenshotType; data: string } | undefined {
  if (!SHOT.test(rel)) return undefined;
  let file: string;
  try {
    const base = realpathSync(path.join(root, EVIDENCE_DIR));
    file = realpathSync(path.join(root, rel));
    if (!file.startsWith(base + path.sep) || statSync(file).size > MAX_SCREENSHOT_BYTES) return undefined;
  } catch {
    return undefined;
  }
  const bytes = readFileSync(file);
  const type = sniffImage(bytes);
  return type ? { type, data: bytes.toString('base64') } : undefined;
}
