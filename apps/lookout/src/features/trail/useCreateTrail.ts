import { useState } from 'react';
import type { TrailDraft, NewTrailInput } from './useTrailDraft';

/** A trail just made: its key and id, and how many of its sources were kept and refused. */
export interface MadeTrail {
  key: string;
  id: string;
  kept: number;
  refused: number;
}

/**
 * Create trail: charts the trail, then sends its sources one at a time (a refused one stays on its row with why).
 * `again` retries the sources not yet kept, on the trail already made.
 */
export function useCreateTrail(
  draft: TrailDraft,
  onCreate: (input: NewTrailInput) => Promise<{ key: string; id: string }>,
  /** A trail this form already made (setup keeps it while the person steps back and forth), and where to keep one. */
  keep?: { made?: MadeTrail; onMade: (m: MadeTrail) => void },
) {
  const [made, setMade] = useState<MadeTrail | undefined>(keep?.made);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const send = async (trail: { key: string; id: string }) => {
    const { kept, refused } = await draft.sources.sendAll(trail.id);
    const next = { ...trail, kept: kept + (made?.kept ?? 0), refused };
    setMade(next);
    keep?.onMade(next);
  };
  const create = () => {
    setBusy(true);
    setError(undefined);
    onCreate(draft.input)
      .then(send)
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  const again = () => {
    if (!made) return;
    setBusy(true);
    void send(made).finally(() => setBusy(false));
  };
  return { made, busy, error, create, again };
}
