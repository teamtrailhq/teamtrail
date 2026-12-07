import os from 'node:os';
import type { RunModel } from './runCommand';

/** The agents a trail was started with, on `model`: one for each ticket ready and unheld, up to `most` at once. */
export interface Crew {
  trail: string;
  most: number;
  model?: RunModel;
}

/** What a crew needs to know, read afresh on every tick. */
export interface CrewState {
  /** Its agents still running. */
  running: number;
  /** Tickets an agent could take that nobody holds (readyWork.ts). */
  ready: number;
  /** Open tickets of the trail an agent works on now (not ones waiting on their checks: their agent moved on). */
  holding: number;
}

const GIB = 1024 ** 3;

/**
 * The most agents this machine runs at once: one per 1.5 GiB of memory (each Claude Code takes several hundred MB,
 * and its tools more), at least two; `$TEAMTRAIL_MAX_AGENTS` sets it. Not the person's choice per trail: the crew
 * gives every ready ticket an agent, and this only keeps the machine usable.
 */
export function machineMost(env: NodeJS.ProcessEnv = process.env, memory = os.totalmem()): number {
  const set = Number(env.TEAMTRAIL_MAX_AGENTS);
  if (Number.isInteger(set) && set >= 1) return set;
  return Math.max(2, Math.floor(memory / (1.5 * GIB)));
}

/**
 * How many agents a crew starts now: one for each ready ticket nobody holds, less the agents already free for it
 * (running and holding nothing yet: a new one about to claim, or one between tickets), within the machine's most.
 */
export function agentsToStart(crew: Crew, s: CrewState): number {
  const free = Math.max(0, s.running - s.holding);
  const wanted = s.ready - free;
  const room = crew.most - s.running;
  return Math.max(0, Math.min(wanted, room));
}
