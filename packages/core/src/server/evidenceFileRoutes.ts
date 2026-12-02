import type { ServerResponse } from 'node:http';
import { readScreenshot } from '../verification/readScreenshot';
import { readEvidenceLog } from '../verification/ticketEvidence';
import { sendJson } from './http';

const READERS: Record<string, { read: (root: string, rel: string) => unknown; missing: string }> = {
  '/verification/log': { read: readEvidenceLog, missing: 'no such log' },
  '/verification/screenshot': { read: readScreenshot, missing: 'no such screenshot' },
};

/**
 * Files kept with an attempt under `.evidence/`, read-only: the end of a check log, and a screenshot as
 * `{ type, data }`. Each reader confines itself to the evidence folder. True when the path was one of these.
 */
export function handleEvidenceFile(root: string, pathname: string, rel: string, res: ServerResponse): boolean {
  const reader = READERS[pathname];
  if (!reader) return false;
  const found = reader.read(root, rel);
  if (found === undefined) sendJson(res, 404, { error: reader.missing });
  else sendJson(res, 200, found);
  return true;
}
