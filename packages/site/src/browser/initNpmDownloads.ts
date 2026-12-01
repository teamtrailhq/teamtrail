import { cachedCount } from './cachedCount';
import { shortCount } from './shortCount';

const PACKAGE = 'teamtrail';

/** Downloads in the last 30 days, from npm's public counts (they allow any origin and cache five minutes). */
async function fetchDownloads(): Promise<number | undefined> {
  const res = await fetch(`https://api.npmjs.org/downloads/point/last-month/${PACKAGE}`);
  if (!res.ok) return undefined;
  const n = ((await res.json()) as { downloads?: number }).downloads;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * Shows last month's npm downloads on the npm buttons and reveals them. If npm can't be reached they stay hidden, and
 * the GitHub button stands alone as before.
 */
export async function initNpmDownloads() {
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-npm-downloads]'));
  if (!buttons.length) return;
  const n = await cachedCount({ key: 'teamtrail.npm-downloads', load: fetchDownloads });
  if (n === undefined) return;
  for (const button of buttons) {
    const count = button.querySelector('[data-npm-count]');
    if (count) count.textContent = shortCount(n);
    button.setAttribute('aria-label', `Teamtrail on npm: ${n} ${n === 1 ? 'download' : 'downloads'} last month`);
    button.hidden = false;
  }
}
