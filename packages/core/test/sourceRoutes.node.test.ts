import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { MarkdownAdapter } from '../src/adapters/markdown/markdownAdapter';
import { nodeMarkdownFs } from '../src/adapters/markdown/nodeMarkdownFs';
import { createTrackerBridge, type TrackerBridge } from '../src/bridge';
import type { TrailSource } from '../src/model/trailSource';
import { chartMap } from '../src/planning/operations/chart';
import { holdsTrailState } from '../src/signedState/trailLocalState';
import { readSourceText } from '../src/sources/readSourceText';
import { SOURCE_LIMITS } from '../src/sources/sourceLimits';
import { tempFolder } from './tempFolder';

let server: http.Server;
let bridge: TrackerBridge;
let base: string;
let root: string;
let mapId: string;

before(async () => {
  root = path.join(tempFolder('teamtrail-source-routes-'), 'repo', '.teamtrail');
  const adapter = new MarkdownAdapter(nodeMarkdownFs(root));
  const empty = { destination: 'Export orders', notes: '', decisions: [], unspecified: [], outOfScope: [] };
  ({
    map: { id: mapId },
  } = await chartMap(adapter, { title: 'Order export', sections: empty, tickets: [] }));
  bridge = createTrackerBridge(root, { env: {}, cwd: path.dirname(root) });
  server = http.createServer((req, res) => void bridge.handle(req, res));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});

after(() => {
  bridge.close();
  server.close();
});

type Reply = { source?: TrailSource; sources?: TrailSource[]; error?: string; removed?: string };
const send = async (p: string, body: string | Blob, type = 'application/json') => {
  const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': type }, body });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Reply };
};
const addFile = (name: string, bytes: Buffer | string, trail = mapId) =>
  send(
    `/trail/sources/file?mapId=${encodeURIComponent(trail)}&name=${encodeURIComponent(name)}`,
    new Blob([typeof bytes === 'string' ? bytes : new Uint8Array(bytes)]),
    'application/octet-stream',
  );
const list = async () => ((await (await fetch(`${base}/trail/sources?mapId=${mapId}`)).json()) as Reply).sources ?? [];

test('a markdown file is kept with its text, local only, and agents read it in parts', async () => {
  const added = await addFile('notes/../../call with Northwind.md', '# Call\n\nThey export to Excel every month.\n');
  assert.equal(added.status, 200);
  const source = added.json.source!;
  assert.equal(source.id, 'source-1');
  assert.equal(source.kind, 'text');
  assert.equal(source.name, 'call with Northwind.md', 'only the last part of a name, never a path');
  const dir = path.join(root, '.sources');
  assert.equal(readFileSync(path.join(dir, '.gitignore'), 'utf8'), '*\n', 'never committed');
  const files = readdirSync(path.join(dir, mapId))
    .filter((f) => !f.startsWith('.'))
    .sort();
  assert.deepEqual(files, ['source-1.json', 'source-1.md', 'source-1.text']);
  const read = readSourceText({ root, mapId, id: 'source-1' });
  assert.match(read?.text ?? '', /export to Excel/);
  assert.equal(read?.next, undefined);
  assert.ok(holdsTrailState(root, mapId), "a trail's sources keep its name taken");
});

test('a link is listed, never fetched; javascript: and repeats are refused', async () => {
  const link = await send(
    '/trail/sources/link',
    JSON.stringify({ mapId, url: 'https://linear.app/acme/issue/ENG-412' }),
  );
  assert.equal(link.status, 200);
  assert.equal(link.json.source?.kind, 'link');
  const bad = await send('/trail/sources/link', JSON.stringify({ mapId, url: 'javascript:alert(1)' }));
  assert.equal(bad.status, 422);
  const again = await send(
    '/trail/sources/link',
    JSON.stringify({ mapId, url: 'https://linear.app/acme/issue/ENG-412' }),
  );
  assert.equal(again.status, 422);
  assert.deepEqual(
    (await list()).map((s) => s.id),
    ['source-1', 'source-2'],
  );
});

test('bytes Teamtrail cannot read are refused, whatever the name says; an unknown trail too', async () => {
  const svg = await addFile('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(svg.status, 422);
  const exe = await addFile('brief.pdf', Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03]));
  assert.equal(exe.status, 422);
  const empty = await addFile('empty.md', '');
  assert.equal(empty.status, 422);
  const nowhere = await addFile('a.md', '# hi', 'no-such-trail');
  assert.equal(nowhere.status, 400);
  assert.equal((await list()).length, 2, 'nothing refused was kept');
});

test('a file past the limit is refused before it is read', async () => {
  const big = Buffer.alloc(SOURCE_LIMITS.fileBytes + 1, 0x61);
  const r = await addFile('huge.txt', big);
  assert.equal(r.status, 413);
  assert.equal((await list()).length, 2);
});

test('removing a source deletes its files; an unknown id is a 404', async () => {
  const gone = await send('/trail/sources/remove', JSON.stringify({ mapId, id: 'source-1' }));
  assert.equal(gone.status, 200);
  assert.equal(existsSync(path.join(root, '.sources', mapId, 'source-1.md')), false);
  const missing = await send('/trail/sources/remove', JSON.stringify({ mapId, id: '../map' }));
  assert.equal(missing.status, 404);
  assert.deepEqual(
    (await list()).map((s) => s.id),
    ['source-2'],
  );
  const next = await addFile('again.txt', 'more');
  assert.equal(next.json.source?.id, 'source-3', 'ids are never given again while the trail keeps sources');
});

test('removing the newest source never lets a new one take its id', async () => {
  const last = (await list()).at(-1)!.id;
  await send('/trail/sources/remove', JSON.stringify({ mapId, id: last }));
  const next = await addFile('later.txt', 'later');
  assert.notEqual(next.json.source?.id, last, `${last} named a source an agent may already know`);
  assert.equal(next.json.source?.id, `source-${Number(last.slice('source-'.length)) + 1}`);
});

test('a dropped .json or .text file never takes the name of a source record or its text', async () => {
  for (const name of ['notes.json', 'notes.text']) {
    const r = await addFile(name, '{"call": "they export to Excel every month"}');
    assert.equal(r.status, 200, name);
    const id = r.json.source!.id;
    const files = readdirSync(path.join(root, '.sources', mapId)).filter((f) => f.startsWith(`${id}.`));
    assert.deepEqual(files.sort(), [`${id}.json`, `${id}.text`, `${id}.txt`]);
    assert.match(readSourceText({ root, mapId, id })?.text ?? '', /export to Excel/);
    assert.equal(JSON.parse(readFileSync(path.join(root, '.sources', mapId, `${id}.json`), 'utf8')).id, id);
  }
  const after = await addFile('after.md', '# still fine');
  assert.equal(after.status, 200, 'later uploads still work');
});
