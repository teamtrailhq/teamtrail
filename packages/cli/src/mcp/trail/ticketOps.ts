import {
  allowedTypes,
  assertNotArchived,
  attention,
  OperationError,
  promoteToTicket,
  release,
  setTicketGuides,
  type Ticket,
  type TicketType,
} from '@teamtrail/core';
import { levelFor, listGuides, recordCharted, recordTypes } from '@teamtrail/core/agents';
import { linkQuestions } from '@teamtrail/core/node';
import type { AgentContext } from './agentContext';
import { afterCriteria, coveredRisks, linkCovers } from './coversRisks';
import { criteriaView, saveCriteria, type CriterionInput } from './criteria';
import { assertGuide } from './guides';
import { knowledgeFor } from './knowledge';
import { tierFields } from './models';
import { offerNext } from './offerNext';
import { assertOwnClaim } from './ownClaim';
import { recoverStalled } from './recoverStalled';
import { settledQuestions } from './settlesQuestions';
import { assertMaySetUp, markSetup, waitForSetup } from './setupTicket';
import { ticketInfo } from './ticketInfo';

export async function nextTicket(
  ctx: AgentContext,
  input: { trail?: string; types?: TicketType[]; guides?: string[] } = {},
) {
  const recovered = await recoverStalled(ctx);
  const snap = await ctx.resolveTrail(input.trail);
  const offer = await offerNext(ctx, snap, input);
  const extra = { ...(recovered.length ? { recovered } : {}), ...offer.fields };
  const t = offer.ticket;
  if (t)
    return {
      ticket: ticketInfo(ctx.root, snap, t, await ctx.decisions(snap.map.id)),
      ...tierFields(ctx, snap, t),
      knowledge: knowledgeFor(ctx.root, snap, t),
      ...extra,
    };
  return { ticket: null, reason: offer.reason, ...extra };
}

export async function releaseTicket(ctx: AgentContext, input: { ticket?: string; trail?: string; reason?: string }) {
  const snap = await ctx.resolveTrail(input.trail);
  const ref = input.ticket ?? ctx.sessions.running()?.info.ticketId;
  if (!ref) throw new OperationError('Which ticket? Pass `ticket`.');
  const t = ctx.findTicket(snap, ref);
  assertOwnClaim(ctx, { mapId: snap.map.id, ticket: t, agent: await ctx.agentId() });
  await release(ctx.adapter, snap.map.id, t.id, { ...ctx.actor(), reason: input.reason });
  ctx.leases.drop(snap.map.id, t.id);
  if (ctx.sessions.running()?.info.ticketId === t.id)
    ctx.sessions.end(true, `Released ${t.key}${input.reason ? ` · ${input.reason}` : ''}`);
  return { released: t.key };
}

/**
 * Who added a ticket after the trail was charted, and while working on what. A new ticket can do work another one
 * holds back (a task beside a junction waiting on the human), so where it came from stays on the ticket.
 */
function addedLine(ctx: AgentContext, hitl?: boolean) {
  const working = ctx.sessions.running()?.info.ticketId;
  const during = working ? ` while working ${ctx.keyOf(working)}` : '';
  const who = hitl ? 'for the human to decide' : 'for agents, without the human';
  return `Added by ${ctx.sessions.running()?.info.agent ?? 'an agent'}${during}, ${who}.`;
}

/** An extra guide on a ticket the agent just added, beyond its type's on the trail (setTicketGuides.ts). */
const addGuide = (ctx: AgentContext, target: { mapId: string; ticketId: string }, id: string) =>
  setTicketGuides(ctx.adapter, target, { kind: 'add', id }, 'agent');

export async function addTicket(
  ctx: AgentContext,
  input: {
    trail?: string;
    title: string;
    type: TicketType;
    body?: string;
    hitl?: boolean;
    blockedBy?: string[];
    fromUnspecified?: string;
    criteria?: CriterionInput[];
    guide?: string;
    setup?: boolean;
    settles?: string[];
  },
) {
  const snap = await ctx.resolveTrail(input.trail);
  assertNotArchived(snap.map);
  const settles = settledQuestions(ctx.root, snap.map.id, input.settles);
  const covers = coveredRisks(ctx.root, snap.map.id, input.criteria ?? []);
  if (input.setup) await assertMaySetUp(ctx, snap, input.type);
  if (input.guide) assertGuide(listGuides(ctx.root), input.guide, input.type);
  if (!allowedTypes(snap.map.mode).includes(input.type))
    throw new OperationError(`${input.type} tickets are disabled on plan-only trails`);
  const s = await ctx.ensureSession();
  const blockers = (input.blockedBy ?? []).map((b) => ctx.findTicket(snap, b).id);
  let t: Ticket;
  if (input.fromUnspecified) {
    t = await promoteToTicket(ctx.adapter, snap.map.id, input.fromUnspecified, {
      type: input.type,
      hitl: input.hitl,
      title: input.title,
      body: input.body,
      blockedBy: blockers,
    });
    s.log(`promoted to ${t.key} · ${input.fromUnspecified}`, 'ok');
  } else {
    t = await ctx.adapter.createTicket(snap.map.id, {
      title: input.title,
      type: input.type,
      hitl: input.hitl,
      body: `${input.body ?? ''}\n\nPart of trail ${snap.map.key}.`.trim(),
    });
    for (const b of blockers) await ctx.adapter.addBlocking(snap.map.id, b, t.id);
  }
  if (input.setup) await markSetup(ctx, snap, t);
  else await waitForSetup(ctx, snap, t);
  recordCharted(ctx.root, snap.map.id, [t.id], { agent: await ctx.agentId(), origin: ctx.origin });
  if (settles.length) linkQuestions(ctx.root, snap.map.id, settles, t.id);
  // the type it was added as: its trail's level applies by it, whatever the file says before its first claim
  recordTypes(ctx.root, snap.map.id, [t]);
  await ctx.adapter.comment(snap.map.id, t.id, await ctx.agentId(), addedLine(ctx, attention(t) === 'hitl'));
  if (input.guide) await addGuide(ctx, { mapId: snap.map.id, ticketId: t.id }, input.guide);
  if (covers.length) linkCovers(ctx.root, snap.map.id, t, covers);
  if (input.criteria?.length) saveCriteria(ctx.root, snap.map, t, input.criteria);
  const fresh = await ctx.load(snap.map.id);
  const created = fresh.tickets.find((x) => x.id === t.id)!;
  // what its criteria cover, and the brief's risks still uncovered (coversRisks.ts)
  const risks = input.criteria?.length ? afterCriteria(ctx.root, fresh) : {};
  return {
    ticket: ticketInfo(ctx.root, fresh, created),
    criteria: criteriaView(ctx.root, fresh, created, levelFor(ctx.root, fresh, created).info.level),
    ...risks,
  };
}
