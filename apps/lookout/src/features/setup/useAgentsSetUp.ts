import { useCallback, useEffect, useState } from 'react';
import { type AgentsSetUp, loadAgentsSetUp } from '../../lib/loadAgentsSetUp';

/** Which agents are set up for this repo, read when setup opens and again after a Connect. */
export function useAgentsSetUp(): { setUp?: AgentsSetUp; refresh: () => void } {
  const [setUp, setSetUp] = useState<AgentsSetUp>();
  const refresh = useCallback(() => {
    void loadAgentsSetUp().then(setSetUp);
  }, []);
  useEffect(refresh, [refresh]);
  return { setUp, refresh };
}
