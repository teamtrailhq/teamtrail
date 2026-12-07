import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { MapSnapshot, Ticket, TrackerAdapter } from '@teamtrail/core';
import { afterEach, describe, expect, it } from 'vitest';
import type { AgentRuns, AgentRunView } from '../src/serve/startAgent/agentRuns';
import { CrewRunner } from '../src/serve/startAgent/crewRunner';
import { SETTLE_MS, startsAnother } from '../src/serve/startAgent/crews';
import { readyWork } from '../src/serve/startAgent/readyWork';

const made: string[] = [];
afterEach(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const ticket = (id: string, o: Partial<Ticket> = {}): Ticket =>
  ({
    id,
    key: `#${id}`,
    title: id,
    type: 'research',
    state: 'open',
    blockedBy: [],
    createdAt: Number(id),
    ...o,
  }) as Ticket;

describe('ready work a crew sizes itself by', () => {
  it('counts open, unclaimed, unblocked tickets an agent may claim, and rework', () => {
    const tickets = [
      ticket('1'),
      ticket('2', { assignee: 'claude-01' }),
      ticket('3', { blockedBy: ['1'] }),
      ticket('4', { type: 'junction' }),
      ticket('5', { state: 'closed' }),
      ticket('6', { status: 'rework' }),
      ticket('7', { type: 'task', hitl: true }),
    ];
    expect(readyWork({ tickets, worktrees: true })).toBe(3);
  });

  it('leaves out types the discovery gate holds, and code work without a worktree per ticket', () => {
    const tickets = [ticket('1'), ticket('2', { type: 'execute' }), ticket('3', { type: 'task' })];
    expect(readyWork({ tickets, worktrees: true, claimable: ['research'] })).toBe(1);
    expect(readyWork({ tickets, worktrees: false })).toBe(1);
    expect(readyWork({ tickets, worktrees: true })).toBe(3);
  });
});

describe('when a crew starts another agent', () => {
  const crew = { trail: 't', most: 3, lastStart: 0 };
  it('starts one at once with none running and work left', () => {
    expect(startsAnother(crew, { running: 0, ready: 1 }, 1)).toBe(true);
    expect(startsAnother(crew, { running: 0, ready: 0 }, 1)).toBe(false);
  });
  it('waits for the last one to claim, and never runs more than its most', () => {
    expect(startsAnother(crew, { running: 1, ready: 2 }, SETTLE_MS - 1)).toBe(false);
    expect(startsAnother(crew, { running: 1, ready: 2 }, SETTLE_MS)).toBe(true);
    expect(startsAnother(crew, { running: 3, ready: 2 }, SETTLE_MS * 2)).toBe(false);
  });
});

/** Runs as the crew sees them: started ones keep running until `end`. */
function fakeRuns() {
  const list: AgentRunView[] = [];
  const runs = {
    start: (trail: string) => {
      const run: AgentRunView = { id: `r${list.length}`, trail, state: 'running', startedAt: '', log: '' };
      list.unshift(run);
      return run;
    },
    onTrail: (trail: string) => list.filter((r) => r.trail === trail),
    stop: (id: string) => {
      const r = list.find((x) => x.id === id && x.state === 'running');
      if (r) r.state = 'stopped';
      return !!r;
    },
  };
  return { runs: runs as unknown as AgentRuns, list };
}

function crewOn(tickets: Ticket[]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-crew-'));
  made.push(root);
  let now = 0;
  const snap = { map: { id: 'export' }, tickets } as unknown as MapSnapshot;
  const tracker = { loadMap: async () => snap } as unknown as TrackerAdapter;
  const { runs, list } = fakeRuns();
  const crews = new CrewRunner({ root, runs, tracker: async () => tracker, now: () => now, tickMs: 60_000 });
  return { crews, list, advance: (ms: number) => (now += ms) };
}

describe('a trail started with a crew', () => {
  it('starts one agent, then another for work nobody holds once the first had time to claim, up to its most', async () => {
    const tickets = [ticket('1'), ticket('2'), ticket('3'), ticket('4')];
    const c = crewOn(tickets);
    c.crews.start('export', { most: 3 });
    expect(c.list).toHaveLength(1);
    await c.crews.tick();
    expect(c.list).toHaveLength(1);
    c.advance(SETTLE_MS);
    await c.crews.tick();
    expect(c.list).toHaveLength(2);
    c.advance(SETTLE_MS);
    await c.crews.tick();
    c.advance(SETTLE_MS);
    await c.crews.tick();
    expect(c.list).toHaveLength(3);
    c.crews.close();
  });

  it('starts none while every ready ticket is held, and stops every agent on Stop', async () => {
    const tickets = [ticket('1', { assignee: 'claude-01' })];
    const c = crewOn(tickets);
    c.crews.start('export', { most: 3 });
    c.advance(SETTLE_MS);
    await c.crews.tick();
    expect(c.list).toHaveLength(1);
    expect(c.crews.stop('export')).toBe(true);
    expect(c.list.every((r) => r.state === 'stopped')).toBe(true);
    expect(c.crews.list()).toEqual([]);
    c.crews.close();
  });

  it('ends once every ticket is closed and no agent runs, and after an agent that failed', async () => {
    const done = crewOn([ticket('1', { state: 'closed' })]);
    done.crews.start('export', { most: 2 });
    done.list[0].state = 'finished';
    await done.crews.tick();
    expect(done.crews.list()).toEqual([]);

    const failed = crewOn([ticket('1'), ticket('2')]);
    failed.crews.start('export', { most: 2 });
    failed.list[0].state = 'failed';
    failed.advance(SETTLE_MS);
    await failed.crews.tick();
    expect(failed.list).toHaveLength(1);
    expect(failed.crews.list()).toEqual([]);
  });
});
