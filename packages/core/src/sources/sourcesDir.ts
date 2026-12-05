import path from 'node:path';

/** The local-only folder of trails' sources: `<tracker dir>/.sources/<mapId>/`, git-ignored. */
export const SOURCES_DIR = '.sources';

const safe = (s: string) => s.replace(/[^\w.-]/g, '_');

/** A trail's sources folder. */
export const sourcesDir = (root: string, mapId: string) => path.join(root, SOURCES_DIR, safe(mapId));
