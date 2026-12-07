import { CRITERION_KINDS, FLOW_LIMITS, FLOW_ROLES, type CriterionKind } from '@teamtrail/core';
import { z } from 'zod';
import type { TrailAgent } from '../agent';
import { text } from '../lineSafety';
import { type DefineTool, guideId, guidesFilter, trail, ticket, ticketType, waitControl } from '../toolKit';

/** Ticket tools: pick, claim, release and add tickets. */
const flowStep = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('goto'), path: z.string().describe('A path in the app, like /changelog') }),
  z.object({ kind: z.literal('click'), role: z.enum(FLOW_ROLES), name: z.string().describe('Its visible name') }),
  z.object({ kind: z.literal('fill'), label: z.string().describe("The field's label"), text: z.string() }),
  z.object({ kind: z.literal('press'), key: z.string().describe('Enter, Escape, Control+A…') }),
  z.object({ kind: z.literal('expect-text'), text: z.string().describe('Text the page shows') }),
  z.object({ kind: z.literal('expect-url'), path: z.string().describe("The page's path, like /changelog?q=v2") }),
]);
const flowInput = z.array(flowStep).max(FLOW_LIMITS.steps);

const criteriaInput = z.array(
  z.object({
    text: z.string().min(1),
    kind: z.enum(CRITERION_KINDS as [CriterionKind, ...CriterionKind[]]),
    source: z.string().optional().describe('The knowledge entry it comes from: its id, e.g. K-3.'),
    flow: flowInput
      .optional()
      .describe(
        'For a criterion a user can see (kind e2e): the steps Teamtrail walks in the running app to check it, written now, before the work. Starts with goto, ends with what the user sees (expect-text or expect-url). The agent that builds the ticket must pass it and cannot change it.',
      ),
    covers: z
      .array(z.string())
      .optional()
      .describe(
        "The brief's risks this criterion checks, by id (RK-1, RK-2, … in the order the brief lists them). The human sees each risk as covered or not when approving the plan.",
      ),
  }),
);

export function registerTicketTools(tool: DefineTool, agent: TrailAgent) {
  tool(
    'next_ticket',
    {
      human: 'none',
      title: 'Next ready ticket',
      description:
        'The oldest open, unblocked, unclaimed ticket, with its body, blockers and the decisions they produced. Does not claim it. With wait=true and nothing claimable, it waits (up to waitSeconds, default 120, max 600) until something on the trail becomes claimable for you (criteria confirmed, a brief or plan accepted, a ticket unblocked or released, a reroute decided, the review limit freed, checks on main settled, a trail started anyway past repo readiness) and returns it, with `waited` saying what woke it; on timeout it returns what next_ticket says now. It never claims or holds anything while waiting.',
      readOnly: true,
    },
    {
      trail,
      types: z.array(ticketType).optional(),
      guides: guidesFilter,
      wait: z
        .boolean()
        .optional()
        .describe('When nothing is claimable now, wait until something is, instead of returning at once.'),
      waitSeconds: z
        .number()
        .int()
        .min(0)
        .max(600)
        .optional()
        .describe('With wait: how long to wait at most (default 120; 50 for Codex).'),
    },
    (a, extra) => agent.nextTicket(a, waitControl(extra, 'Waiting for work to become claimable')),
  );

  tool(
    'claim_ticket',
    {
      human: 'none',
      title: 'Claim a ticket',
      description:
        'Assign a ticket to you (default: the next ready one) and start working it. Fails if another agent got it first. When the ticket has guides, the result has `claimed.guides` (each with instructions, a checklist and required checks): take on the roles they describe, and answer every checklist at completion.',
    },
    {
      trail,
      ticket: ticket.optional(),
      guides: guidesFilter,
      touches: z
        .array(z.string().min(1).max(300))
        .max(50)
        .optional()
        .describe(
          'Path globs you expect to change (e.g. ["src/notify/**", "package.json"]). Another live claim on the same files comes back as a warning, and the human sees the overlap.',
        ),
      workspace: z
        .boolean()
        .optional()
        .describe(
          'Ask for your own git worktree and branch for this ticket (default: the project setting). The result gives its path: edit files there.',
        ),
    },
    (a) => agent.claimTicket(a),
  );

  tool(
    'release_ticket',
    {
      human: 'none',
      title: 'Release a ticket',
      description: 'Give a claimed ticket back to the frontier without closing it.',
    },
    { trail, ticket: ticket.optional(), reason: z.string().optional() },
    (a) => agent.releaseTicket(a),
  );

  tool(
    'add_ticket',
    {
      human: 'none',
      title: 'Add a ticket',
      description:
        'Add a ticket to the trail, optionally blocked by existing tickets, or promote a Not yet specified line (fromUnspecified).',
    },
    {
      trail,
      title: z.string().min(1),
      type: ticketType,
      body: text().optional(),
      hitl: z.boolean().optional(),
      blockedBy: z.array(z.string()).optional(),
      fromUnspecified: z.string().optional(),
      criteria: criteriaInput.optional().describe('Acceptance criteria: what must be true for this ticket to be done.'),
      guide: guideId.optional(),
      setup: z
        .boolean()
        .optional()
        .describe(
          'Only on a new repo (no project yet): this ticket sets the project up and proposes the checks in verification.json. One per trail; every other task and execute ticket waits for it.',
        ),
      settles: z
        .array(z.string())
        .optional()
        .describe(
          "The brief's open questions this ticket takes up, by id (Q-1, Q-2, … in the brief's order). The brief shows each as open, then answered once this ticket closes.",
        ),
    },
    (a) => agent.addTicket(a),
  );

  tool(
    'set_criteria',
    {
      human: 'none',
      title: 'Set acceptance criteria',
      description:
        "What must be true for a ticket to be done, agreed before the work starts. Replaces the ticket's criteria (numbered AC-1, AC-2, …); only its assignee may, or the agent that charted it before anyone claims it. Once the human confirmed them, this only proposes a change: the confirmed ones stay in force until the human takes yours. Cover the business rules suggested with the claim. When completing, give evidence for each.",
    },
    { trail, ticket, criteria: criteriaInput },
    (a) => agent.setCriteria(a),
  );
}
