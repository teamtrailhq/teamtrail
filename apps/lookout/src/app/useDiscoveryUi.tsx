import { decisionsAsked, type MapSnapshot, type PendingQuestion } from '@teamtrail/core';
import { useState } from 'react';
import {
  BriefDialog,
  BriefInboxCard,
  briefQuestionsOf,
  BriefReadyDialog,
  DiscoveryBanner,
  openDecisions,
  PlanApproval,
  useBrief,
  useBriefReady,
  usePlanApproval,
} from '../features/discovery';
import { type AgentRunsControl, resumeCommand } from '../features/trail';
import { useShown } from '../hooks/useShown';
import { loadPrefs } from '../lib';
import { managedSignIn } from '../lib/managedSignIn';

const agentOf = () => (loadPrefs().agent === 'codex' ? 'codex' : 'claude');

/** The command that starts an agent on the trail, while no open ticket of it has one; else undefined. */
function startCommand(snap: MapSnapshot | undefined, runs: AgentRunsControl) {
  if (!snap || snap.tickets.some((t) => t.state === 'open' && t.assignee)) return undefined;
  // an agent this Lookout started is on it (AgentRunBanner says so)
  const run = runs.latest(snap.map.id);
  if (run?.state === 'running' || run?.state === 'stopping') return undefined;
  // a crew started here waits for work and starts its agents itself
  if (runs.crew(snap.map.id) !== undefined) return undefined;
  // a server that runs agents itself has its own way to start them (Run agents, Start the trail)
  if (managedSignIn()?.agents || managedSignIn()?.trailAgents) return undefined;
  return resumeCommand(agentOf(), snap.map.id);
}

/** Start the trail from the banner, where this Lookout can run Claude Code on it. */
function runOf(runs: AgentRunsControl, mapId: string | undefined) {
  if (!runs.available || !mapId || agentOf() !== 'claude') return undefined;
  return {
    busy: runs.busy,
    blocked: runs.blocked,
    error: runs.error,
    models: runs.models,
    start: () => void runs.start(mapId),
  };
}

/** The agent on the trail, the brief's author first: who revises a brief the trail lead asked changes to. */
function agentOn(snap: MapSnapshot | undefined, author?: string) {
  const on = (snap?.tickets ?? []).filter((t) => t.state === 'open' && t.assignee).map((t) => t.assignee!);
  return on.find((a) => a === author) ?? on[0];
}

/**
 * The discovery step's UI pieces for the current trail: map banner, Communication card (until the queue loads), the
 * "research is done" dialog once per submitted brief, and the review dialog.
 */
export function useDiscoveryUi(
  snap: MapSnapshot | undefined,
  runs: AgentRunsControl,
  openTicket?: (mapId: string, ticketId: string) => void,
  /** Agents' open questions: the banner counts the decisions asked, as the queue's brief item does. */
  pending: PendingQuestion[] = [],
) {
  const d = useBrief(snap);
  const mapId = snap?.map.id;
  const [open, setOpen] = useState(false);
  const review = () => setOpen(true);
  const b = d.brief;
  const ready = useBriefReady(b);
  // Accept binds to the brief as the dialog opened it; a resubmission meanwhile waits for "Review again".
  const shown = useShown(open ? b?.mapId : undefined, d.hash);
  // the brief and every ticket's criteria, approved in one step from the same dialog
  const plan = usePlanApproval({ snap, brief: b, hash: d.hash });
  const s = b?.sections;
  // Accept and Approve warn while the trail's decisions are still open; Answer first opens the first of them
  const questions = briefQuestionsOf(b, d.links, snap);
  const decisions = openDecisions(snap, questions);
  const answer =
    openTicket && mapId
      ? (ticketId: string) => {
          setOpen(false);
          openTicket(mapId, ticketId);
        }
      : undefined;
  const reviewing = b && open && (
    <BriefDialog
      brief={b}
      error={d.error}
      changed={shown.changed}
      onReviewAgain={shown.reviewAgain}
      planOffered={plan.available}
      decisions={decisions}
      questions={questions}
      onAnswer={answer}
      plan={
        plan.available && (
          <PlanApproval plan={plan} decisions={decisions} onAnswer={answer} onApproved={() => setOpen(false)} />
        )
      }
      onAccept={() => void d.accept(shown.hash).then((ok) => ok && setOpen(false))}
      onRequestChanges={(note) => void d.requestChanges(note).then((ok) => ok && setOpen(false))}
      onClose={() => setOpen(false)}
    />
  );
  const announce = ready.show && !open && (
    <BriefReadyDialog
      onReview={() => {
        ready.close();
        review();
      }}
      onClose={ready.close}
    />
  );
  const banner = b && (
    <DiscoveryBanner
      brief={b}
      onReview={review}
      start={startCommand(snap, runs)}
      agent={agentOn(snap, b.author)}
      decisions={snap ? decisionsAsked(snap, pending).length : 0}
      run={runOf(runs, mapId)}
    />
  );
  return {
    /** Opens the review dialog for the current trail's brief. */
    review,
    /** Whether discovery was skipped on this trail, once loaded (for trailDone). */
    discovery: d.discovery,
    briefText: s ? [s.existing, s.conventions, s.dataModel, s.api].join('\n') : '',
    banner,
    /** Hands-off's home, which has no map: the banner while the brief waits on an agent's revision. */
    awaitingRevision: b?.status === 'changes-requested' && banner,
    /** Only while a brief waits for review: non-null means one does. */
    inboxCard: b?.status === 'submitted' && <BriefInboxCard brief={b} onReview={review} />,
    dialog: reviewing,
    /** "Research is done", once per submitted brief: Hands-on's way in (Hands-off lists the plan instead). */
    announce,
  };
}
