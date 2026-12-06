import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { briefQuestions, MarkdownAdapter } from '@teamtrail/core';
import { nodeMarkdownFs, questionLinks } from '@teamtrail/core/node';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TrailAgent } from '../src/mcp/agent';
import { createMcpServer } from '../src/mcp/server';
import { callTool } from './fakes/callTool';

let root: string;
const open: { close(): void | Promise<void> }[] = [];

async function connect() {
  const agent = new TrailAgent({ root, agent: 'claude-01', pollMs: 20 });
  const server = createMcpServer(agent, '0.0.0-test');
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'claude-code', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  open.push({ close: () => agent.close() }, client);
  return async <T = Record<string, unknown>>(name: string, args: Record<string, unknown> = {}) => {
    const r = (await callTool(client, root, name, args)) as { isError?: boolean; content: { text: string }[] };
    if (r.isError) throw new Error(r.content[0].text);
    return JSON.parse(r.content[0].text) as T;
  };
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-brief-questions-'));
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(root, { recursive: true, force: true });
});

type Started = { trail: { id: string }; tickets: { key: string; type: string }[] };
const QUESTIONS = ['Which zip library?', 'Who may export?', 'How long are exports kept?'];

describe("a brief's open questions over MCP", () => {
  it('links each to the ticket that takes it up, refusing ids the brief has not got', async () => {
    const call = await connect();
    const started = await call<Started>('start_trail', {
      title: 'Data export',
      destination: 'Admins export their organization data',
      tickets: [{ ref: 'zip', title: 'Pick the zip library', type: 'junction' }],
    });
    const mapId = started.trail.id;
    const junction = started.tickets.find((t) => t.type === 'junction')!;
    const brief = { summary: 'Export as a zip.', existing: '- src/export.ts: none yet', openQuestions: QUESTIONS };

    // an unknown question or ticket refuses the whole brief, before it is written
    await expect(
      call('submit_brief', { ...brief, takenUpBy: [{ question: 'Q-9', ticket: junction.key }] }),
    ).rejects.toThrow(/no Q-9 \(its open questions: Q-1, Q-2, Q-3\)/);
    await call('submit_brief', { ...brief, takenUpBy: [{ question: 'Q-1', ticket: junction.key }] });

    await expect(call('add_ticket', { title: 'Roles', type: 'junction', settles: ['Q-7'] })).rejects.toThrow(
      /settles: the brief has no Q-7/,
    );
    const added = await call<{ ticket: { id: string } }>('add_ticket', {
      title: 'Who may export',
      type: 'junction',
      settles: ['Q-2'],
    });

    const snap = await new MarkdownAdapter(nodeMarkdownFs(root), root).loadMap(mapId);
    const idOf = (key: string) => snap.tickets.find((t) => t.key === key)?.id;
    expect(questionLinks(root, mapId)).toEqual([
      { question: QUESTIONS[0], ticketId: idOf(junction.key) },
      { question: QUESTIONS[1], ticketId: added.ticket.id },
    ]);
    const states = briefQuestions(QUESTIONS, questionLinks(root, mapId), snap.tickets).map((q) => [q.id, q.state]);
    expect(states).toEqual([
      ['Q-1', 'open'],
      ['Q-2', 'open'],
      ['Q-3', 'not-taken-up'],
    ]);
  });
});
