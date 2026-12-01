import { githubButton } from './githubButton';
import { npmButton } from './npmButton';

/**
 * GitHub and npm in the bar: one bordered box in two halves, stars opening the repo and downloads the package. In
 * the phone menu they are two full-width buttons, each a big enough target.
 */
export function repoButtons(o: { words: boolean }) {
  const buttons = githubButton(o) + npmButton(o);
  return o.words ? buttons : `<span class="site-repo">${buttons}</span>`;
}
