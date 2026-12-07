import type { TrackerAdapter } from '@teamtrail/core';
import { claimableNow, readWorkspaceSettings } from '@teamtrail/core/agents';
import type { AgentRuns, AgentRunView } from './agentRuns';
import { agentsToStart, type Crew, machineMost } from './crews';
import { readyWork } from './readyWork';
import type { RunModel } from './runCommand';

const TICK_MS = 5_000;

const live = (r: AgentRunView) => r.state === 'running' || r.state === 'stopping';

/**
 * Start the trail with a crew: on the person's click, every ticket ready and nobody's gets its own agent, each its own
 * Claude Code (claims keep two from taking one), up to what the machine runs at once (crews.ts). It starts one now
 * and the rest as tickets get ready, so no ready ticket waits for another's agent. Only while the person keeps it
 * started: Stop ends the crew and its agents, and so does the Lookout stopping. It starts nothing for a trail nobody
 * started here, and nothing after every ticket is closed.
 */
export class CrewRunner {
  private crews = new Map<string, Crew>();
  private timer?: NodeJS.Timeout;
  private ticking = false;

  constructor(
    private o: {
      root: string;
      runs: AgentRuns;
      tracker: () => Promise<TrackerAdapter>;
      /** The most agents at once (crews.ts); this machine's by default. */
      most?: number;
      tickMs?: number;
    },
  ) {}

  /** The most agents this Lookout runs at once on a trail. */
  get most() {
    return this.o.most ?? machineMost();
  }

  /** The crews started here and not stopped: each trail and the most agents it runs at once. */
  list(): { trail: string; most: number }[] {
    return [...this.crews.values()].map(({ trail, most }) => ({ trail, most }));
  }

  /** Starts the trail's crew (or changes its model) and its first agent when none runs. */
  start(trail: string, o: { model?: RunModel } = {}): AgentRunView {
    const crew: Crew = { trail, most: this.most, model: o.model };
    this.crews.set(trail, crew);
    this.timer ??= setInterval(() => void this.tick(), this.o.tickMs ?? TICK_MS);
    this.timer.unref?.();
    return this.o.runs.onTrail(trail).find(live) ?? this.o.runs.start(trail, o.model);
  }

  /** Stops the crew and every agent it runs on the trail. */
  stop(trail: string): boolean {
    const had = this.crews.delete(trail);
    const stopped = this.o.runs.onTrail(trail).filter((r) => this.o.runs.stop(r.id));
    return had || stopped.length > 0;
  }

  /** One look at every crew: start an agent where the rule says so (crews.ts), end crews whose trail is done. */
  async tick() {
    if (this.ticking) return;
    this.ticking = true;
    try {
      for (const crew of [...this.crews.values()]) await this.look(crew);
    } finally {
      this.ticking = false;
    }
  }

  private async look(crew: Crew) {
    const tracker = await this.o.tracker();
    const snap = await tracker.loadMap(crew.trail).catch(() => undefined);
    const runs = this.o.runs.onTrail(crew.trail);
    const running = runs.filter(live).length;
    // an agent that failed with none left running would fail again: the crew ends, Start again tries anew
    if (running === 0 && runs[0]?.state === 'failed') return void this.crews.delete(crew.trail);
    if (!snap || snap.map.archived || !snap.tickets.some((t) => t.state === 'open')) {
      if (running === 0) this.crews.delete(crew.trail);
      return;
    }
    const ready = readyWork({
      tickets: snap.tickets,
      claimable: claimableNow(this.o.root, crew.trail),
      worktrees: readWorkspaceSettings(this.o.root).settings.worktrees,
    });
    const holding = snap.tickets.filter((t) => t.state === 'open' && t.assignee && t.status !== 'verifying').length;
    const start = agentsToStart(crew, { running, ready, holding });
    for (let i = 0; i < start; i++) this.o.runs.start(crew.trail, crew.model);
  }

  close() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    this.crews.clear();
  }
}
