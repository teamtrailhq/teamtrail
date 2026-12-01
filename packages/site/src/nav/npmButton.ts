import { NAV_ICONS } from './navIcons';
import { SITE_LINKS } from './siteLinks';

/**
 * The npm button: npm's wordmark and last month's downloads, opening the package's page. Hidden until a page fills
 * in the count (browser/initNpmDownloads.ts), so without it the GitHub button stands alone as before.
 */
export function npmButton(o: { words: boolean }) {
  const size = o.words ? '' : ' site-btn--sm';
  const link = `href="${SITE_LINKS.npm}" target="_blank" rel="noopener" aria-label="Teamtrail on npm"`;
  return `<a class="site-btn${size} site-npm" ${link} data-npm-downloads hidden>${NAV_ICONS.npm}<span class="site-npm-count" data-npm-count></span></a>`;
}
