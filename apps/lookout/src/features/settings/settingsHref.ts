import type { SettingsRoute } from './types';

/**
 * The URL for a Settings route, keeping every other query parameter: `?settings=<section>` for a deep link,
 * `?settings=<group>` for a group, `basics/<section>` for a section opened on its own from Basics, a bare `?settings=` for the page with no group chosen, and no parameter when closed.
 */
export function settingsHref(href: string, route: SettingsRoute | null): string {
  const url = new URL(href);
  url.searchParams.delete('settings');
  if (!route) return url.toString();
  const at = route.section ?? route.group ?? '';
  url.searchParams.set('settings', route.from && route.section ? `${route.from}/${route.section}` : at);
  return url.toString();
}
