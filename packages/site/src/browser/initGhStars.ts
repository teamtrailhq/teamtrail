import { cachedCount } from './cachedCount';
import { shortCount } from './shortCount';

const REPO = 'teamtrailhq/teamtrail';

async function fetchStars(): Promise<number | undefined> {
  const res = await fetch(`https://api.github.com/repos/${REPO}`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) return undefined;
  const n = ((await res.json()) as { stargazers_count?: number }).stargazers_count;
  return typeof n === 'number' ? n : undefined;
}

/** Shows the repo's star count on the GitHub buttons. If GitHub can't be reached, the button stays as it was. */
export async function initGhStars() {
  const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-gh-stars]'));
  if (!slots.length) return;
  const n = await cachedCount({ key: 'teamtrail.gh-stars', load: fetchStars });
  if (n === undefined) return;
  for (const slot of slots) {
    const count = slot.querySelector('[data-gh-count]');
    if (count) count.textContent = shortCount(n);
    slot.setAttribute('aria-label', `${n} ${n === 1 ? 'star' : 'stars'}`);
    slot.hidden = false;
  }
}
