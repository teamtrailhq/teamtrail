import type { MapSnapshot, PendingQuestion } from '@teamtrail/core';
import { AgentRunBanner, useAgentRuns } from '../features/trail';
import { useDiscoveryUi } from './useDiscoveryUi';
import { useRerouteUi } from './useRerouteUi';
import { useTrailDoneUi } from './useTrailDoneUi';

/**
 * Everything the current trail shows beyond its tickets: the discovery step (banner, Communication card, brief
 * review), reroutes (banner, map preview, review), the agent this Lookout runs on it in the background, and whether it's done (its proofs, the destination reached
 * dialog). Banners and dialogs come combined, so zones place them once.
 */
export function useTrailUi(input: {
  snap?: MapSnapshot;
  selectMap?: (mapId: string) => void;
  openTicket: (mapId: string, ticketId: string) => void;
  openTrailChecks: (mapId: string) => void;
  /** Agents' open questions (the activity's pending). */
  pending: PendingQuestion[];
}) {
  const { snap } = input;
  const runs = useAgentRuns();
  const discovery = useDiscoveryUi(snap, runs, input.openTicket, input.pending);
  const reroute = useRerouteUi(snap, input.selectMap);
  const done = useTrailDoneUi({ snap, pendingReroutes: reroute.pending, discovery: discovery.discovery, ...input });
  return {
    briefText: discovery.briefText,
    inboxCard: discovery.inboxCard,
    review: discovery.review,
    banner: (
      <>
        <AgentRunBanner runs={runs} trail={snap?.map.id} />
        {discovery.banner}
        {reroute.banner}
      </>
    ),
    /** Hands-off's home: the brief waiting on an agent's revision, since it has no map for the banner. */
    awaitingRevision: discovery.awaitingRevision,
    preview: reroute.preview,
    proofs: done.proofs,
    done: done.done,
    openReroute: reroute.openReroute,
    /** Hands-on only: "research is done" (Hands-off's home lists the plan to approve instead). */
    announce: discovery.announce,
    dialog: (
      <>
        {discovery.dialog}
        {reroute.dialog}
        {done.dialog}
      </>
    ),
  };
}
