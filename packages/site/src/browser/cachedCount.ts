const MAX_AGE = 60 * 60 * 1000;

/**
 * A count kept for this tab for an hour (sessionStorage under `key`), else fetched with `load` and kept. Undefined
 * when it can't be had; blocked storage only means it is fetched again next time.
 */
export async function cachedCount(o: { key: string; load: () => Promise<number | undefined> }) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(o.key) ?? 'null') as { n: number; at: number } | null;
    if (hit && typeof hit.n === 'number' && Date.now() - hit.at < MAX_AGE) return hit.n;
  } catch {
    // Storage blocked or bad JSON: fetch again.
  }
  const n = await o.load().catch(() => undefined);
  if (n === undefined) return undefined;
  try {
    sessionStorage.setItem(o.key, JSON.stringify({ n, at: Date.now() }));
  } catch {
    // Not kept this time; fine.
  }
  return n;
}
