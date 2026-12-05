import { useEffect, useState } from 'react';
import { canStartInTerminal, type StartResult, startInTerminal } from '../../lib/startInTerminal';

/**
 * Start the trail in the person's Terminal: offered only where this Lookout can (macOS, this machine, Claude Code),
 * else the command to copy stays the way. `result` says how the last click went.
 */
export function useStartInTerminal(target: 'claude' | 'codex') {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<StartResult>();
  useEffect(() => {
    if (target !== 'claude') return;
    let live = true;
    void canStartInTerminal().then((ok) => live && setAvailable(ok));
    return () => {
      live = false;
    };
  }, [target]);
  const start = (trail: string) => {
    setBusy(true);
    void startInTerminal(trail).then((r) => {
      setResult(r);
      setBusy(false);
    });
  };
  return { available: available && target === 'claude', busy, result, start };
}
