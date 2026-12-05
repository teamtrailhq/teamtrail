import { useEffect, useState } from 'react';
import { apiBase } from '../../lib/apiBase';

/** No checks file in the repo: never made, or deleted since it was approved here. */
const NO_FILE = new Set(['none', 'removed']);

/**
 * Whether the project has nothing set up: its trails have loaded and there are none, and the repo has no checks
 * file (`GET /verification/config`). That is a tracker folder made anew, after a reset, so setup can open again.
 * False until known, so setup never flashes open while loading.
 */
export function useFreshProject(o: { project?: string; loaded: boolean; hasTrail: boolean }): boolean {
  const [noChecks, setNoChecks] = useState<{ project: string; none: boolean }>();
  const ask = !!o.project && o.loaded && !o.hasTrail;
  useEffect(() => {
    if (!ask || !o.project) return;
    let live = true;
    const project = o.project;
    void fetch(`${apiBase()}/verification/config`)
      .then((r) => (r.ok ? (r.json() as Promise<{ approval?: { state?: string } }>) : undefined))
      .then((v) => live && setNoChecks({ project, none: NO_FILE.has(v?.approval?.state ?? '') }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [ask, o.project]);
  return ask && noChecks?.project === o.project && noChecks?.none === true;
}
