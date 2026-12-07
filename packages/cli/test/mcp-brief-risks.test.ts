import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { riskLinks } from '@teamtrail/core/node';
import { readCriteria } from '@teamtrail/core/agents';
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
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-brief-risks-'));
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(root, { recursive: true, force: true });
});

type Started = { trail: { id: string } };
const RISKS = ['Permission leak to scoped staff.', 'Formula injection in CSVs.', 'Retries duplicate the file.'];

describe("a brief's risks over MCP", () => {
  it('links each criterion to the risks it covers, says which are left, and keeps covers out of the criteria', async () => {
    const call = await connect();
    const started = await call<Started>('start_trail', {
      title: 'Data export',
      destination: 'Admins export their organization data',
    });
    const mapId = started.trail.id;
    const brief = await call<{ brief: { risks: { id: string; state: string }[] } }>('submit_brief', {
      summary: 'Export as a zip.',
      existing: '- src/export.ts: none yet',
      risks: RISKS.map((r) => `- ${r}`).join('\n'),
    });
    expect(brief.brief.risks.map((r) => `${r.id} ${r.state}`)).toEqual([
      'RK-1 not-covered',
      'RK-2 not-covered',
      'RK-3 not-covered',
    ]);

    // an id the brief hasn't got refuses the whole call, before anything is written
    await expect(
      call('add_ticket', {
        title: 'Export module',
        type: 'execute',
        criteria: [{ text: 'Staff get 403', kind: 'security', covers: ['RK-9'] }],
      }),
    ).rejects.toThrow(/covers: the brief has no RK-9 \(its risks: RK-1, RK-2, RK-3\)/);

    const added = await call<{ ticket: { id: string }; risksNotCovered?: string[] }>('add_ticket', {
      title: 'Export module',
      type: 'execute',
      criteria: [
        { text: 'Staff without clients.manage get 403', kind: 'security', covers: ['RK-1'] },
        { text: 'Cells starting with = are quoted', kind: 'unit', covers: ['RK-2'] },
      ],
    });
    expect(added.risksNotCovered).toEqual([`RK-3: ${RISKS[2]}`]);
    const id = added.ticket.id;
    expect(riskLinks(root, mapId)).toEqual([
      { risk: RISKS[0], ticketId: id, criterion: 'AC-1' },
      { risk: RISKS[1], ticketId: id, criterion: 'AC-2' },
    ]);
    // display only: the criteria themselves (and their hash) carry no covers
    const written = readCriteria(root, mapId).find((c) => c.ticketId === id)!;
    expect(written.criteria.every((c) => !('covers' in c))).toBe(true);

    // criteria written again say what they cover now
    const again = await call<{ risksNotCovered?: string[] }>('set_criteria', {
      ticket: id,
      criteria: [{ text: 'Retries overwrite one object', kind: 'unit', covers: ['RK-3'] }],
    });
    expect(riskLinks(root, mapId)).toEqual([{ risk: RISKS[2], ticketId: id, criterion: 'AC-1' }]);
    expect(again.risksNotCovered).toEqual([`RK-1: ${RISKS[0]}`, `RK-2: ${RISKS[1]}`]);
  });
});
