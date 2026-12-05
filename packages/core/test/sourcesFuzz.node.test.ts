import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractText } from '../src/sources/extractText';
import { sniffSource } from '../src/sources/sniffSource';
import type { SourceKind } from '../src/sources/sourceKind';
import { makeDocx, makePptx, makeSimplePdf, makeXlsx, para, seeded } from './sourcesFixtures';

const KINDS: SourceKind[] = ['pdf', 'docx', 'pptx', 'xlsx', 'text', 'image'];

function randomBytes(rand: () => number, n: number): Buffer {
  return Buffer.from(Array.from({ length: n }, () => Math.floor(rand() * 256)));
}

/** A real file with some of its bytes flipped, so parsing gets past the first checks before it meets damage. */
function damaged(rand: () => number, b: Buffer): Buffer {
  const copy = Buffer.from(b);
  const flips = 1 + Math.floor(rand() * 20);
  for (let i = 0; i < flips; i++) copy[Math.floor(rand() * copy.length)] = Math.floor(rand() * 256);
  return rand() < 0.3 ? copy.subarray(0, Math.floor(rand() * copy.length)) : copy;
}

test('extractText and sniffSource never throw on random or damaged bytes', () => {
  const rand = seeded(20261205);
  const samples: Record<SourceKind, Buffer> = {
    pdf: makeSimplePdf(['BT /F1 12 Tf [(Some) -300 (text)] TJ ET'], { flate: true }),
    docx: makeDocx(para('Some text &amp; more')),
    pptx: makePptx({ 1: { lines: ['A'] }, 2: { lines: ['B'], notes: 'n' } }),
    xlsx: makeXlsx(),
    text: Buffer.from('plain text'),
    image: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  };
  for (const kind of KINDS) {
    for (let i = 0; i < 200; i++) {
      const bytes = i % 2 ? randomBytes(rand, Math.floor(rand() * 4096)) : damaged(rand, samples[kind]);
      const got = extractText({ bytes, kind });
      assert.equal(typeof got.text, 'string');
      sniffSource({ bytes, name: 'f.txt' });
    }
  }
});

test('hostile PDF shapes stay bounded', () => {
  const deep = '%PDF-1.7\n1 0 obj ' + '['.repeat(100_000) + '\nendobj\n' + '('.repeat(100_000) + ')'.repeat(200_000);
  const started = Date.now();
  assert.equal(typeof extractText({ bytes: Buffer.from(deep, 'latin1'), kind: 'pdf' }).text, 'string');
  const many = '%PDF-1.7\n' + Array.from({ length: 30_000 }, (_, i) => `${i + 1} 0 obj << /A [`).join('\n');
  assert.equal(typeof extractText({ bytes: Buffer.from(many, 'latin1'), kind: 'pdf' }).text, 'string');
  assert.ok(Date.now() - started < 10_000, 'hostile shapes are read in bounded time');
});
