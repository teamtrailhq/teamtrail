const POLL_MS = 250;

/**
 * Waits until the app answers at `url` (any HTTP response below 500), it exits, or `timeoutMs` passes. Undefined when
 * it is ready; otherwise why not.
 */
export async function waitReady(o: {
  url: string;
  timeoutMs: number;
  exited: Promise<string>;
}): Promise<string | undefined> {
  const deadline = Date.now() + o.timeoutMs;
  let gone: string | undefined;
  void o.exited.then((why) => (gone = why));
  while (Date.now() < deadline) {
    if (gone) return gone;
    try {
      const res = await fetch(o.url, { signal: AbortSignal.timeout(2_000), redirect: 'manual' });
      await res.body?.cancel();
      if (res.status < 500) return undefined;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  return gone ?? `the app didn't answer at ${o.url} within ${Math.round(o.timeoutMs / 1000)} s`;
}
