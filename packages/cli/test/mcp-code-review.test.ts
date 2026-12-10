import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { readVerdicts } from '@teamtrail/core/agents';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { TrailAgent } from '../src/mcp/agent';
import { createMcpServer } from '../src/mcp/server';
import { callTool } from './fakes/callTool';
import { approveAllHere } from './fakes/trailLead';

let root: string;
const open: { close(): void | Promise<void> }[] = [];
type Call = <T = Record<string, unknown>>(name: string, args?: Record<string, unknown>) => Promise<T>;

async function connect(agentName: string): Promise<Call> {
  const agent = new TrailAgent({ root, agent: agentName, pollMs: 20 });
  const server = createMcpServer(agent, '0.0.0-test');
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'claude-code', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  open.push({ close: () => agent.close() }, client);
  return async (name, args = {}) => {
    const r = (await callTool(client, root, name, args)) as { isError?: boolean; content: { text: string }[] };
    if (r.isError) throw new Error(r.content[0].text);
    return JSON.parse(r.content[0].text);
  };
}

/** A built ticket waiting for review, with the code review pass on or off; `reviewer` has claimed the review. */
async function claimedReview(reviewer: string, codeReview?: boolean) {
  const checks = { ok: { run: [process.execPath, '-e', 'process.exit(0)'] } };
  const config = { v: 1, checks, run: ['ok'], default: 'checks+review', ...(codeReview ? { codeReview } : {}) };
  fs.writeFileSync(path.join(root, 'verification.json'), JSON.stringify(config));
  approveAllHere(root);
  const worker = await connect('gemini-01');
  const started = await worker<{ trail: { id: string }; tickets: { key: string }[] }>('start_trail', {
    discovery: false,
    title: 'Changelog',
    destination: 'A changelog page',
    tickets: [{ ref: 'build', title: 'Build the page', type: 'execute' }],
  });
  const key = started.tickets[0].key;
  await worker('claim_ticket', { ticket: key });
  await worker('report_completion', { resolution: 'Built the page' });
  const call = await connect(reviewer);
  const next = await call<{ ticket: { key: string } }>('next_ticket');
  const claim = await call<{ codeReview?: string }>('claim_ticket', { ticket: next.ticket.key });
  return { call, claim, mapId: started.trail.id, ticketId: key.replace('#', '') };
}

beforeEach(() => {
  root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'teamtrail-code-review-')), '.teamtrail');
  fs.mkdirSync(root, { recursive: true });
});
afterEach(async () => {
  for (const o of open.splice(0)) await o.close();
  fs.rmSync(path.dirname(root), { recursive: true, force: true });
});

it('off: a review is claimed and answered as before', async () => {
  const r = await claimedReview('claude-02');
  expect(r.claim.codeReview).toBeUndefined();
  await r.call('submit_review', { verdict: 'PASS', summary: 'Fine' });
  expect(readVerdicts(root, r.mapId, r.ticketId)[0].codeReview).toBeUndefined();
});

it.each([
  ['claude-02', /Run your code-review skill .* at medium effort/],
  ['codex-01', /Run: codex review "/],
  ['cursor-01', /your own tool's code review if it has one/],
])('on: %s is told how to run its own', async (name, how) => {
  const { claim } = await claimedReview(name, true);
  expect(claim.codeReview).toMatch(how);
  expect(claim.codeReview).toMatch(/on top of any guides/);
});

it('on: what the reviewer ran is kept on the verdict', async () => {
  const r = await claimedReview('codex-01', true);
  const codeReview = { ran: true, with: 'codex review' };
  const done = await r.call<{ phase: string }>('submit_review', { verdict: 'PASS', summary: 'Fine', codeReview });
  expect(done.phase).toBe('done');
  expect(readVerdicts(root, r.mapId, r.ticketId)[0].codeReview).toEqual(codeReview);
});

it('on: skipping it, or saying nothing, never holds the review', async () => {
  const r = await claimedReview('claude-02', true);
  const done = await r.call<{ phase: string }>('submit_review', { verdict: 'PASS', summary: 'Fine' });
  expect(done.phase).toBe('done');
  const said = { ran: false, why: "the reviewer didn't say" };
  expect(readVerdicts(root, r.mapId, r.ticketId)[0].codeReview).toEqual(said);
});
