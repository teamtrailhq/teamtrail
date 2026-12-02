import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { decided } from '@teamtrail/core';
import { readBrief, readCriteria, writeBrief } from '@teamtrail/core/agents';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TrailAgent } from '../src/mcp/agent';
import { createMcpServer } from '../src/mcp/server';
import { callTool } from './fakes/callTool';
import { approveAllHere } from './fakes/trailLead';

let repo: string;
let root: string;
const open: { close(): void | Promise<void> }[] = [];

async function connect(agentName = 'claude-01') {
  const agent = new TrailAgent({ root, agent: agentName, pollMs: 20 });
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

function writeConfig(level = 'checks') {
  fs.writeFileSync(
    path.join(root, 'verification.json'),
    JSON.stringify({
      v: 1,
      default: level,
      checks: {
        check: { run: [process.execPath, '-e', "process.exit(require('fs').existsSync('fixed.txt') ? 0 : 1)"] },
      },
      run: ['check'],
    }),
  );
  approveAllHere(root);
}

const acceptBrief = (mapId: string, call: (n: string, a?: Record<string, unknown>) => Promise<unknown>) =>
  call('submit_brief', { summary: 'Search page.', existing: '- `src/search.ts`' }).then(() => {
    writeBrief(root, decided(readBrief(root, mapId)!, { kind: 'accept' }));
    approveAllHere(root);
  });

beforeEach(() => {
  repo = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-flows-'));
  root = path.join(repo, '.teamtrail');
  fs.mkdirSync(root);
  fs.writeFileSync(path.join(repo, 'fixed.txt'), 'ok');
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(repo, { recursive: true, force: true });
});

describe('user flows over MCP', () => {
  it('a criterion carries its flow as written, and a flow that cannot be walked is refused with why', async () => {
    writeConfig();
    const call = await connect();
    const m = await call<{ trail: { id: string }; tickets: { key: string; type: string }[] }>('start_trail', {
      title: 'Changelog',
      destination: 'Find a release by keyword',
      tickets: [{ ref: 'build', title: 'Build search', type: 'execute' }],
    });
    await acceptBrief(m.trail.id, call);
    const build = m.tickets.find((t) => t.type === 'execute')!.key;
    const flow = [
      { kind: 'goto', path: '/changelog' },
      { kind: 'fill', label: 'Search', text: 'v2' },
      { kind: 'press', key: 'Enter' },
      { kind: 'expect-text', text: 'Release 2.0' },
    ];
    await call('set_criteria', {
      ticket: build,
      criteria: [{ text: 'Searching v2 shows the 2.0 release', kind: 'e2e', flow }],
    });
    const saved = readCriteria(root, m.trail.id)[0].criteria[0];
    expect(saved).toMatchObject({ id: 'AC-1', kind: 'e2e', flow });

    const offSite = [
      { kind: 'goto', path: 'https://example.test/' },
      { kind: 'expect-text', text: 'x' },
    ];
    await expect(
      call('set_criteria', { ticket: build, criteria: [{ text: 'Leaves the app', kind: 'e2e', flow: offSite }] }),
    ).rejects.toThrow(/criterion 1's flow: step 1 \(goto\) needs a path in the app/);
    await expect(
      call('set_criteria', {
        ticket: build,
        criteria: [{ text: 'Unknown role', kind: 'e2e', flow: [{ kind: 'click', role: 'iframe', name: 'x' }] }],
      }),
    ).rejects.toThrow();
  });
});
