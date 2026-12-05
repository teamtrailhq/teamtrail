import { oneLine } from '../model/safeText';
import { SOURCE_LIMITS } from './sourceLimits';

/** A dropped file's or link's name as one line: its last path part only, at most 160 characters, never empty. */
export function sourceName(name: string, fallback: string): string {
  const last = oneLine(name).split(/[\\/]/).pop() ?? '';
  const cut = last.slice(0, SOURCE_LIMITS.nameChars).trim();
  return cut || fallback;
}
