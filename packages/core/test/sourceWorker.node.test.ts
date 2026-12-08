import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { extractInWorker, serveSourceWorker } from '../src/sources/sourceWorker';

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
}
