import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { decided } from '@teamtrail/core';
import { readBrief, writeBrief } from '@teamtrail/core/agents';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TrailAgent } from '../src/mcp/agent';
import { createMcpServer } from '../src/mcp/server';
import { callTool } from './fakes/callTool';

let root: string;
const open: { close(): void | Promise<void> }[] = [];

type Told = { briefChangesRequested?: { trail: string; note?: string; next: string } };

async function connect(name: string) {
  const agent = new TrailAgent({ root, agent: name, pollMs: 20 });
  const server = createMcpServer(agent, '0.0.0-test');
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'claude-code', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  open.push({ close: () => agent.close() }, client);
  return async <T = Told>(tool: string, args: Record<string, unknown> = {}) => {
    const r = (await callTool(client, root, tool, args)) as { isError?: boolean; content: { text: string }[] };
    if (r.isError) throw new Error(r.content[0].text);
    return JSON.parse(r.content[0].text) as T & Told;
  };
}

/** The trail lead's Request changes, as the Lookout writes it. */
const requestChanges = (mapId: string, note: string) =>
  writeBrief(root, decided(readBrief(root, mapId)!, { kind: 'request-changes', note }));

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-brief-changes-'));
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(root, { recursive: true, force: true });
});

describe('the trail lead asks for changes to the brief', () => {
  it("tells an agent on the trail at its next call, once per request, with the lead's note", async () => {
    const call = await connect('claude-01');
    const started = await call<{ trail: { id: string } }>('start_trail', {
      title: 'Data export',
      destination: 'Admins export their organization data',
    });
    const mapId = started.trail.id;
    await call('submit_brief', { summary: 'Export as a zip.', existing: '- src/export.ts: none yet' });
    expect((await call('status')).briefChangesRequested).toBeUndefined();

    requestChanges(mapId, 'Only Polish strings, no English');
    const told = await call('status');
    expect(told.briefChangesRequested).toMatchObject({ trail: mapId, note: 'Only Polish strings, no English' });
    expect(told.briefChangesRequested?.next).toMatch(/submit_brief/);
    expect((await call('status')).briefChangesRequested).toBeUndefined();

    // a new request after a resubmission is told again
    await call('submit_brief', { summary: 'Export as a zip, Polish only.', existing: '- src/export.ts: none yet' });
    requestChanges(mapId, 'Name the bucket');
    expect((await call('status')).briefChangesRequested?.note).toBe('Name the bucket');
  });

  it('tells nothing to an agent that works on no trail yet', async () => {
    const lead = await connect('claude-01');
    const started = await lead<{ trail: { id: string } }>('start_trail', {
      title: 'Data export',
      destination: 'Export',
    });
    await lead('submit_brief', { summary: 'Export as a zip.', existing: '- src/export.ts: none yet' });
    requestChanges(started.trail.id, 'Only Polish strings');
    const other = await connect('codex-02');
    expect((await other('projects_status')).briefChangesRequested).toBeUndefined();
  });
});
