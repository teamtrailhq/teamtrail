import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { extractInWorker } from '../src/sources/extractInWorker';
import { serveSourceWorker } from '../src/sources/serveSourceWorker';
import { slotQueue } from '../src/sources/slotQueue';

// The worker loads this same file, as the CLI's worker loads cli.js: there it only reads.
if (!serveSourceWorker()) {
  const entry = fileURLToPath(import.meta.url);

  test("an upload's text is read in a worker thread, off the server's event loop", async () => {
    let ticks = 0;
    const timer = setInterval(() => ticks++, 1);
    const read = await extractInWorker(entry)({ bytes: Buffer.from('﻿Line one\r\nLine two'), kind: 'text' });
    clearInterval(timer);
    assert.deepEqual(read, { text: 'Line one\nLine two' });
    assert.ok(ticks > 0, 'the event loop kept turning while the worker read');
  });

  test('a file that takes too long is kept without its text, and its worker stopped', async () => {
    const read = await extractInWorker(entry, 1)({ bytes: Buffer.from('slow'), kind: 'text' });
    assert.equal(read.text, '');
    assert.match(read.note ?? '', /took too long/);
  });

  test('a worker that cannot start keeps the file with no text instead of failing the upload', async () => {
    const read = await extractInWorker('')({ bytes: Buffer.from('text'), kind: 'text' });
    assert.equal(read.text, '');
    assert.match(read.note ?? '', /No text could be read/);
  });

  test('many uploads at once read their text a few at a time, every one answered', async () => {
    const extract = extractInWorker(entry);
    const reads = await Promise.all(
      Array.from({ length: 6 }, (_, i) => extract({ bytes: Buffer.from(`file ${i}`), kind: 'text' })),
    );
    assert.deepEqual(
      reads.map((r) => r.text),
      Array.from({ length: 6 }, (_, i) => `file ${i}`),
    );
  });

  test('the queue runs no more tasks at once than it allows, in the order they came', async () => {
    const run = slotQueue(2);
    let now = 0;
    let most = 0;
    const order: number[] = [];
    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        run(async () => {
          now++;
          most = Math.max(most, now);
          order.push(i);
          await new Promise((r) => setTimeout(r, 5));
          now--;
        }),
      ),
    );
    assert.equal(most, 2);
    assert.deepEqual(order, [0, 1, 2, 3, 4]);
  });
}
