import type { RunModel } from './runCommand';

/** The agents a trail was started with: at most `most` at once, on `model`. */
export interface Crew {
  trail: string;
  most: number;
  model?: RunModel;
  /** When its last agent was started: the next waits a moment, so that one claims its ticket first. */
  lastStart: number;
}

/** What a crew needs to know, read afresh on every tick. */
export interface CrewState {
  /** Its agents still running. */
  running: number;
  /** Tickets an agent could take that nobody holds (readyWork.ts). */
  ready: number;
}

/** How long a new agent gets to claim a ticket before another starts for the work still left. */
export const SETTLE_MS = 60_000;

/**
 * Whether a crew starts one more agent now: fewer running than its most, work nobody holds, and the agent started
 * last had time to claim some (else it would be counted twice). With none running, one starts at once for any work.
 */
export function startsAnother(crew: Crew, s: CrewState, now: number): boolean {
  if (s.running >= crew.most || s.ready === 0) return false;
  return s.running === 0 || now - crew.lastStart >= SETTLE_MS;
}
