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
) {
  const [made, setMade] = useState<MadeTrail>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const send = async (trail: { key: string; id: string }) => {
    const { kept, refused } = await draft.sources.sendAll(trail.id);
    setMade((m) => ({ ...trail, kept: kept + (m?.kept ?? 0), refused }));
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
