import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { addSourceFile } from '../src/sources/addSourceFile';
import { SOURCE_LIMITS } from '../src/sources/sourceLimits';
import { SourceRefusal } from '../src/sources/sourceRefusal';
import { sourcesDir } from '../src/sources/sourcesDir';
import { xlsxSheetRows } from '../src/sources/xlsxSheetRows';
import { tempFolder } from './tempFolder';

test("a project's trails share one limit for their files", async () => {
  const root = path.join(tempFolder('teamtrail-source-limits-'), '.teamtrail');
  // another trail already keeps nearly the whole project's room
  const other = sourcesDir(root, 'other-trail');
  mkdirSync(other, { recursive: true });
  const big = {
    id: 'source-1',
    kind: 'pdf',
    name: 'big.pdf',
    size: SOURCE_LIMITS.projectBytes - 10,
    addedAt: '',
    by: 'lookout',
  };
  writeFileSync(path.join(other, 'source-1.json'), JSON.stringify(big));
  const add = (trails?: string[]) =>
    addSourceFile({
      root,
      mapId: 'this-trail',
      name: 'notes.md',
      bytes: Buffer.from('# a call, long enough'),
      by: 'lookout',
      trails,
    });
  await assert.rejects(add(['other-trail', 'this-trail']), (e) => e instanceof SourceRefusal && /1 GB/.test(e.message));
  assert.deepEqual(readdirSync(path.dirname(other)).sort(), ['other-trail'], 'nothing kept');
  // a trail deleted by hand no longer counts
  assert.equal((await add(['this-trail'])).id, 'source-1');
});

test('a spreadsheet row with empty cells between two values is read in linear time', () => {
  const cell = (r: string, v: string) => `<c r="${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
  const row = (n: number) => `<row r="${n}">${cell(`A${n}`, 'x')}${cell(`XFD${n}`, 'y')}</row>`;
  const xml = `<worksheet><sheetData>${Array.from({ length: 200 }, (_, i) => row(i + 1)).join('')}</sheetData></worksheet>`;
  const started = performance.now();
  const rows = xlsxSheetRows({ xml, shared: [], maxRows: 1000 });
  const ms = performance.now() - started;
  assert.equal(rows.length, 200);
  assert.equal(rows[0], `x${'\t'.repeat(16383)}y`);
  assert.ok(ms < 2000, `took ${Math.round(ms)} ms`);
  const trailing = `<worksheet><sheetData><row r="1">${cell('A1', 'a')}<c r="C1"><v></v></c></row></sheetData></worksheet>`;
  assert.deepEqual(
    xlsxSheetRows({ xml: trailing, shared: [], maxRows: 10 }),
    ['a'],
    'empty cells at the end are left out',
  );
});
