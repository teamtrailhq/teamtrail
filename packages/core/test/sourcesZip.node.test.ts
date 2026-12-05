import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readZip } from '../src/sources/zipEntries';
import { makeZip } from './sourcesFixtures';

test('reads stored and deflated entries, only the wanted ones', () => {
  for (const store of [true, false]) {
    const zip = makeZip({ 'a.txt': 'alpha', 'dir/b.xml': '<b>beta</b>', 'c.bin': Buffer.from([1, 2, 3]) }, { store });
    const got = readZip(zip, (n) => n !== 'c.bin');
    assert.deepEqual([...got.keys()], ['a.txt', 'dir/b.xml']);
    assert.equal(got.get('a.txt')?.toString(), 'alpha');
    assert.equal(got.get('dir/b.xml')?.toString(), '<b>beta</b>');
  }
});

test('a corrupt or truncated zip gives an empty map', () => {
  const zip = makeZip({ 'a.txt': 'alpha' });
  assert.equal(readZip(Buffer.from('PK\u0003\u0004 nonsense'), () => true).size, 0);
  assert.equal(readZip(zip.subarray(0, zip.length - 30), () => true).size, 0);
  const shifted = Buffer.from(zip);
  shifted.writeUInt32LE(9999, shifted.length - 6);
  assert.equal(readZip(shifted, () => true).size, 0);
  assert.equal(readZip(Buffer.alloc(0), () => true).size, 0);
});

test('an entry that inflates past 20 MB is dropped, the others kept', () => {
  const zip = makeZip({ 'bomb.xml': Buffer.alloc(21 * 1024 * 1024), 'ok.xml': 'fine' });
  assert.ok(zip.length < 100_000, 'the bomb compresses to almost nothing');
  const got = readZip(zip, () => true);
  assert.equal(got.has('bomb.xml'), false);
  assert.equal(got.get('ok.xml')?.toString(), 'fine');
});

test('encrypted entries are skipped', () => {
  const zip = makeZip({ 'a.txt': 'alpha' }, { store: true });
  const central = zip.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  zip.writeUInt16LE(zip.readUInt16LE(central + 8) | 1, central + 8);
  assert.equal(readZip(zip, () => true).size, 0);
});
