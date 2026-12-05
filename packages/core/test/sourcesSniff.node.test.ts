import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sniffSource } from '../src/sources/sniffSource';
import { makeDocx, makePptx, makeSimplePdf, makeXlsx, makeZip, para } from './sourcesFixtures';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

test('sniffs each kind by its bytes, whatever the name says', () => {
  assert.equal(sniffSource({ bytes: makeSimplePdf(['BT (hi) Tj ET']), name: 'notes.txt' }), 'pdf');
  assert.equal(sniffSource({ bytes: makeDocx(para('Hi')), name: 'x.bin' }), 'docx');
  assert.equal(sniffSource({ bytes: makePptx({ 1: { lines: ['A'] } }), name: 'deck' }), 'pptx');
  assert.equal(sniffSource({ bytes: makeXlsx(), name: 'sheet.xlsx' }), 'xlsx');
  assert.equal(sniffSource({ bytes: PNG, name: 'shot.txt' }), 'image');
  assert.equal(sniffSource({ bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0]), name: 'a.jpg' }), 'image');
  assert.equal(sniffSource({ bytes: Buffer.from('GIF89a....'), name: 'a.gif' }), 'image');
  assert.equal(sniffSource({ bytes: Buffer.from('RIFF\0\0\0\0WEBPVP8 '), name: 'a.webp' }), 'image');
});

test('text: UTF-8 with an allowed extension or none, BOM allowed', () => {
  const text = Buffer.from('# Call notes\nZoë said: ship it.\n');
  for (const name of ['call.md', 'CALL.TXT', 'call.vtt', 'data.csv', 'page.html', 'conf.yml', 'README'])
    assert.equal(sniffSource({ bytes: text, name }), 'text', name);
  assert.equal(sniffSource({ bytes: Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), text]), name: 'a.md' }), 'text');
});

test('refused: a known extension with other bytes, unknown extensions, NUL bytes, bad UTF-8, SVG, other zips', () => {
  const text = Buffer.from('just some words');
  assert.equal(sniffSource({ bytes: text, name: 'brief.pdf' }), undefined);
  assert.equal(sniffSource({ bytes: text, name: 'script.sh' }), undefined);
  assert.equal(sniffSource({ bytes: text, name: 'run.exe' }), undefined);
  assert.equal(sniffSource({ bytes: Buffer.from('a\0b'), name: 'a.txt' }), undefined);
  assert.equal(sniffSource({ bytes: Buffer.from([0x61, 0xc3, 0x28]), name: 'a.txt' }), undefined);
  const svg = Buffer.from('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
  assert.equal(sniffSource({ bytes: svg, name: 'logo.svg' }), undefined);
  assert.equal(sniffSource({ bytes: svg, name: 'logo.xml' }), undefined);
  assert.equal(sniffSource({ bytes: Buffer.from('<svg viewBox="0 0 1 1"/>'), name: 'x.html' }), undefined);
  assert.equal(sniffSource({ bytes: makeZip({ 'a.txt': 'hello' }), name: 'a.zip' }), undefined);
  assert.equal(sniffSource({ bytes: Buffer.from('PK\u0003\u0004garbage'), name: 'a.docx' }), undefined);
  assert.equal(sniffSource({ bytes: Buffer.alloc(0), name: 'empty' }), 'text');
});
