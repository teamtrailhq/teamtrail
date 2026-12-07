import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { MapSnapshot, Ticket, TrackerAdapter } from '@teamtrail/core';
import { afterEach, describe, expect, it } from 'vitest';
import type { AgentRuns, AgentRunView } from '../src/serve/startAgent/agentRuns';
import { CrewRunner } from '../src/serve/startAgent/crewRunner';
import { agentsToStart, machineMost } from '../src/serve/startAgent/crews';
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

describe('how many agents a crew starts', () => {
  const crew = { trail: 't', most: 20 };
  it('starts one for every ready ticket nobody holds, at once', () => {
    expect(agentsToStart(crew, { running: 0, ready: 7, holding: 0 })).toBe(7);
    expect(agentsToStart(crew, { running: 0, ready: 0, holding: 0 })).toBe(0);
  });
  it('counts agents holding nothing as free for the work, so no ticket gets two', () => {
    // two just started and haven't claimed: the four ready tickets need two more
    expect(agentsToStart(crew, { running: 2, ready: 4, holding: 0 })).toBe(2);
    // three at work on tickets, one between tickets: three more for four ready
    expect(agentsToStart(crew, { running: 4, ready: 4, holding: 3 })).toBe(3);
    expect(agentsToStart(crew, { running: 4, ready: 1, holding: 0 })).toBe(0);
  });
  it("never runs more than the machine's most", () => {
    expect(agentsToStart({ trail: 't', most: 5 }, { running: 3, ready: 10, holding: 3 })).toBe(2);
  });
  it('sizes the most by memory, at least two, or as $TEAMTRAIL_MAX_AGENTS says', () => {
    const gib = 1024 ** 3;
    expect(machineMost({}, 32 * gib)).toBe(21);
    expect(machineMost({}, 2 * gib)).toBe(2);
    expect(machineMost({ TEAMTRAIL_MAX_AGENTS: '100' }, 8 * gib)).toBe(100);
    expect(machineMost({ TEAMTRAIL_MAX_AGENTS: 'lots' }, 8 * gib)).toBe(5);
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

function crewOn(tickets: Ticket[], most = 20) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-crew-'));
  made.push(root);
  const snap = { map: { id: 'export' }, tickets } as unknown as MapSnapshot;
  const tracker = { loadMap: async () => snap } as unknown as TrackerAdapter;
  const { runs, list } = fakeRuns();
  const crews = new CrewRunner({ root, runs, tracker: async () => tracker, most, tickMs: 60_000 });
  return { crews, list, snap };
}

describe('a trail started with a crew', () => {
  it('gives every ready ticket an agent, and one more as each ticket gets ready', async () => {
    const tickets = [ticket('1'), ticket('2'), ticket('3'), ticket('4', { blockedBy: ['1'] })];
    const c = crewOn(tickets);
    c.crews.start('export');
    expect(c.list).toHaveLength(1);
    await c.crews.tick();
    expect(c.list).toHaveLength(3);
    // the agents claim; nothing more starts while they hold every ready ticket
    for (const [i, t] of tickets.slice(0, 3).entries()) t.assignee = `claude-0${i + 1}`;
    await c.crews.tick();
    expect(c.list).toHaveLength(3);
    // #1 closes: #4 is ready, and #1's agent is free for it
    Object.assign(tickets[0], { state: 'closed', assignee: undefined });
    await c.crews.tick();
    expect(c.list).toHaveLength(3);
    c.crews.close();
  });

  it("stays within the machine's most", async () => {
    const c = crewOn(
      Array.from({ length: 10 }, (_, i) => ticket(String(i + 1))),
      4,
    );
    c.crews.start('export');
    await c.crews.tick();
    expect(c.list).toHaveLength(4);
    c.crews.close();
  });

  it('starts none while every ready ticket is held, and stops every agent on Stop', async () => {
    const c = crewOn([ticket('1', { assignee: 'claude-01' })]);
    c.crews.start('export');
    await c.crews.tick();
    expect(c.list).toHaveLength(1);
    expect(c.crews.stop('export')).toBe(true);
    expect(c.list.every((r) => r.state === 'stopped')).toBe(true);
    expect(c.crews.list()).toEqual([]);
    c.crews.close();
  });

  it('ends once every ticket is closed and no agent runs, and after an agent that failed', async () => {
    const done = crewOn([ticket('1', { state: 'closed' })]);
    done.crews.start('export');
    done.list[0].state = 'finished';
    await done.crews.tick();
    expect(done.crews.list()).toEqual([]);

    const failed = crewOn([ticket('1'), ticket('2')]);
    failed.crews.start('export');
    failed.list[0].state = 'failed';
    await failed.crews.tick();
    expect(failed.list).toHaveLength(1);
    expect(failed.crews.list()).toEqual([]);
  });
});
