import type { GapStanding, Proof, ProofPostRecord } from '@teamtrail/core';
import { useState } from 'react';
import { useLiveLoad } from '../../hooks/useLiveLoad';
import { apiBase } from '../../lib/apiBase';
import { trustChanged } from '../../lib/trustChanged';

export interface TicketProofView {
  proof: Proof;
  /** Who is on each gap and what closes it (core's proof/gapPlan.ts); missing from an older server. */
  plan?: GapStanding[];
  /** Signed with this machine's key, ready for a pull request. */
  markdown: string;
  /** This machine's public key file, relative to the tracker folder, to commit. */
  keyFile?: string;
  /** What this machine last posted to the ticket's pull request. */
  post?: ProofPostRecord;
  /** `sha256:` of the proof's commit and gaps: what Merge anyway accepts (core's proof/gapsHash.ts). */
  gapsHash?: string;
  /** The trail lead's Merge anyway that accepted exactly these gaps, when there is one. */
  mergeAnyway?: { by: string; at: number };
}

/** A ticket's proof as the server builds it, fresh after verification and posting events. null without a server. */
export function useTicketProof(mapId: string, ticketId: string) {
  const [view, setView] = useState<TicketProofView | null>();
  useLiveLoad({
    load: async () => {
      const q = new URLSearchParams({ mapId, ticketId });
      const r = await fetch(`${apiBase()}/proof/ticket?${q}`);
      if (!r.ok) return null;
      // `missing`: the server doesn't hold the ticket yet (or any more); its file changing loads it again
      const body = (await r.json()) as TicketProofView | { missing: true };
      return 'missing' in body ? null : body;
    },
    show: setView,
    failed: () => setView(null),
    view: `${mapId}/${ticketId}`,
    changed: (p) => p.includes(`tickets/${ticketId}.md`),
    // `tracker`: a GitHub or Linear trail changed (its decisions are part of the proof); markdown has `changed`
    events: {
      verification: () => true,
      proof: () => true,
      trust: (data) => trustChanged(data).approvals,
      tracker: () => true,
    },
  });
  return view;
}
