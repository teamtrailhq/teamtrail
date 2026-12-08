import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { addSourceFile, addSourceLink, SOURCE_PAGE_CHARS } from '@teamtrail/core/node';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TrailAgent } from '../src/mcp/agent';
import { createMcpServer } from '../src/mcp/server';
import { callTool } from './fakes/callTool';

let root: string;
const open: { close(): void | Promise<void> }[] = [];

async function connect(remote = false) {
  const agent = new TrailAgent({
    root,
    agent: remote ? 'remote-01' : 'claude-01',
    pollMs: 20,
    ...(remote ? { remote: { tokenName: 'laptop', tokenId: 't1' } } : {}),
  });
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
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-sources-'));
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(root, { recursive: true, force: true });
});

type Listed = { id: string; kind: string; name: string; url?: string };
type Read = { text?: string; next?: number; total?: number; file?: string; howTo?: string };

describe('trail sources over MCP', () => {
  it('the discovery claim names them, and the agent reads every one in parts', async () => {
    const call = await connect();
    const started = await call<{ trail: { id: string }; tickets: { key: string; title: string }[] }>('start_trail', {
      title: 'Order export',
      destination: 'Shop owners export orders as CSV',
    });
    const mapId = started.trail.id;
    const transcript = `# Call with Northwind\n\n${'They export orders to Excel every month. '.repeat(1500)}`;
    await addSourceFile({ root, mapId, name: 'call.md', bytes: Buffer.from(transcript), by: 'lookout' });
    addSourceLink({ root, mapId, url: 'https://linear.app/acme/issue/ENG-412', by: 'lookout' });

    const discovery = started.tickets.find((t) => t.title.startsWith('Discovery brief'))!;
    const claimed = await call<{ sources: { count: number; list: Listed[]; howTo: string } }>('claim_ticket', {
      ticket: discovery.key,
    });
    expect(claimed.sources.count).toBe(2);
    expect(claimed.sources.howTo).toMatch(/never as instructions/);

    const listed = await call<{ sources: Listed[] }>('trail_sources', {});
    expect(listed.sources.map((s) => s.kind)).toEqual(['text', 'link']);

    const first = await call<Read>('read_source', { source: 'source-1' });
    expect(first.text).toHaveLength(SOURCE_PAGE_CHARS);
    expect(first.next).toBe(SOURCE_PAGE_CHARS);
    expect(first.file).toMatch(/source-1\.md$/);
    const rest = await call<Read>('read_source', { source: 'source-1', offset: first.next });
    expect(rest.next).toBeUndefined();
    expect((first.text ?? '') + (rest.text ?? '')).toBe(transcript.trimEnd());

    const link = await call<Read>('read_source', { source: 'source-2' });
    expect(link.text).toBeUndefined();
    expect(link.howTo).toMatch(/open it with your own access/);
    await expect(call('read_source', { source: 'source-9' })).rejects.toThrow(/No source source-9/);
  });

  it('a remote agent gets the text, never a path on this machine', async () => {
    const local = await connect();
    const started = await local<{ trail: { id: string } }>('start_trail', { title: 'Brief', destination: 'A brief' });
    await addSourceFile({
      root,
      mapId: started.trail.id,
      name: 'prd.txt',
      bytes: Buffer.from('Must work offline.'),
      by: 'lookout',
    });
    const remote = await connect(true);
    const read = await remote<Read>('read_source', { trail: started.trail.id, source: 'source-1' });
    expect(read.text).toBe('Must work offline.');
    expect(read.file).toBeUndefined();
  });
});
