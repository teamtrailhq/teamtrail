import type { AgentRun } from './agentRuns';

/** How spend reads next to its dollars: a short tag and the line behind it. */
export interface BillingNote {
  kind: 'plan' | 'api' | 'estimate';
  tag: string;
  text: string;
}

const PLAN: BillingNote = {
  kind: 'plan',
  tag: 'on your plan',
  text: 'Claude Code is signed in with your Claude plan: this is what these tokens would cost at API prices, not a bill. Your plan’s usage limits apply instead.',
};
const API: BillingNote = {
  kind: 'api',
  tag: 'API key',
  text: 'Claude Code runs on an API key here: this is about what it is billed, at API list prices.',
};
const ESTIMATE: BillingNote = {
  kind: 'estimate',
  tag: 'estimate',
  text: 'An estimate at API list prices. On a Claude plan it isn’t billed (your plan’s limits apply); with an API key it’s about what you pay.',
};

/**
 * Whether a trail's spend is a bill: from what the agents this Lookout ran on it said when they started (an API key
 * on any of them makes it one). Agents started by hand don't say, so a trail with none reads as an estimate.
 */
export function billingNote(runs: Pick<AgentRun, 'billing'>[]): BillingNote {
  if (runs.some((r) => r.billing === 'api')) return API;
  if (runs.some((r) => r.billing === 'plan')) return PLAN;
  return ESTIMATE;
}

/** One run's note, for its banner: undefined until it said. */
export const runBilling = (run: Pick<AgentRun, 'billing'>) => (run.billing ? billingNote([run]) : undefined);
