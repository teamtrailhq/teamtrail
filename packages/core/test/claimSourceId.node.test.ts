import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { claimSourceId } from '../src/sources/claimSourceId';
import { sourcesDir } from '../src/sources/sourcesDir';
import { tempFolder } from './tempFolder';

const draft = { kind: 'link' as const, name: 'a link', url: 'https://example.com', addedAt: '2026-12-08', by: 'test' };

/** A fresh trail's sources folder, made. */
function folder() {
  const root = tempFolder('tt-claim-source-');
  const dir = sourcesDir(root, 'trail');
  mkdirSync(dir, { recursive: true });
  return { root, dir };
}

for (const mark of ['Infinity', '1e300', '99999999999999999999', '-4', 'nine']) {
  test(`a high-water mark of ${mark} is no id, so the next claim ends at once`, () => {
    const { root, dir } = folder();
    writeFileSync(path.join(dir, '.last-id'), mark);
    assert.equal(claimSourceId(root, 'trail', draft).id, 'source-1');
    assert.equal(claimSourceId(root, 'trail', draft).id, 'source-2');
  });
}

test('a file named past what a count reaches is no id either', () => {
  const { root, dir } = folder();
  writeFileSync(path.join(dir, 'source-99999999999999999999.json'), '{}');
  assert.equal(claimSourceId(root, 'trail', draft).id, 'source-1');
});

test('a mark that cannot be written keeps the source claimed, and leaves no temp file', () => {
  const { root, dir } = folder();
  mkdirSync(path.join(dir, '.last-id'));
  const source = claimSourceId(root, 'trail', draft);
  assert.equal(source.id, 'source-1');
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, 'source-1.json'), 'utf8')).id, 'source-1');
  assert.deepEqual(readdirSync(dir).sort(), ['.last-id', 'source-1.json']);
});

test('the mark is written whole, so a removed source’s id is never given again', () => {
  const { root, dir } = folder();
  claimSourceId(root, 'trail', draft);
  claimSourceId(root, 'trail', draft);
  assert.equal(readFileSync(path.join(dir, '.last-id'), 'utf8'), '2');
  assert.deepEqual(
    readdirSync(dir).filter((n) => n.endsWith('.tmp')),
    [],
  );
});
