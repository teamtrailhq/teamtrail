import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { collectScreenshots, MAX_SCREENSHOT_BYTES } from '../src/criteria/screenshots';
import { readScreenshot } from '../src/verification/readScreenshot';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(16, 2)]);

let dir: string;
let repo: string;
let outside: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), 'tt-shots-'));
  repo = path.join(dir, 'repo');
  outside = path.join(dir, 'outside');
  mkdirSync(path.join(repo, 'shots'), { recursive: true });
  mkdirSync(outside);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const collect = (evidence: { id: string; evidence: string }[]) =>
  collectScreenshots({ root: repo, repoRoot: repo, mapId: 'm', ticketId: '4', attemptId: 'A-2', evidence });

describe('screenshots as evidence', () => {
  it('copies a named PNG or JPEG into the attempt, typed by its bytes, and serves it back', () => {
    writeFileSync(path.join(repo, 'shots/cart.png'), PNG);
    writeFileSync(path.join(repo, 'shots/photo.png'), JPEG);
    const [a, b] = collect([
      { id: 'AC-1', evidence: 'screenshot:shots/cart.png' },
      { id: 'AC-2', evidence: 'screenshot: shots/photo.png' },
      { id: 'AC-3', evidence: 'check:test' },
    ]);
    expect(a).toMatchObject({ criterion: 'AC-1', from: 'shots/cart.png', type: 'image/png', bytes: PNG.length });
    expect(a).toMatchObject({ file: '.evidence/m/4/A-2/shots/AC-1.png' });
    expect(b).toMatchObject({ type: 'image/jpeg', file: '.evidence/m/4/A-2/shots/AC-2.jpg' });
    expect(readScreenshot(repo, '.evidence/m/4/A-2/shots/AC-1.png')).toEqual({
      type: 'image/png',
      data: PNG.toString('base64'),
    });
  });

  it("keeps nothing it can't vouch for, and says why", () => {
    writeFileSync(path.join(repo, 'shots/fake.png'), '<svg onload="x()"/>');
    writeFileSync(path.join(outside, 'secret.png'), PNG);
    symlinkSync(path.join(outside, 'secret.png'), path.join(repo, 'shots/link.png'));
    writeFileSync(path.join(repo, 'shots/big.png'), Buffer.concat([PNG, Buffer.alloc(MAX_SCREENSHOT_BYTES)]));
    const found = collect([
      { id: 'AC-1', evidence: 'screenshot:shots/fake.png' },
      { id: 'AC-2', evidence: 'screenshot:shots/link.png' },
      { id: 'AC-3', evidence: 'screenshot:../outside/secret.png' },
      { id: 'AC-4', evidence: `screenshot:${path.join(outside, 'secret.png')}` },
      { id: 'AC-5', evidence: 'screenshot:shots/big.png' },
      { id: 'AC-6', evidence: 'screenshot:shots/none.png' },
    ]);
    expect(found.map((f) => ('problem' in f ? f.problem : 'kept'))).toEqual([
      'not a PNG, JPEG, WebP or GIF',
      'reached through a symbolic link',
      'not a plain path inside the repo',
      'not a plain path inside the repo',
      'larger than 4 MB',
      'not found',
    ]);
  });

  it('serves only the copies it made', () => {
    writeFileSync(path.join(repo, 'shots/cart.png'), PNG);
    expect(readScreenshot(repo, 'shots/cart.png')).toBeUndefined();
    expect(readScreenshot(repo, '.evidence/m/4/A-2/shots/../../../../shots/cart.png')).toBeUndefined();
    mkdirSync(path.join(repo, '.evidence/m/4/A-2/shots'), { recursive: true });
    writeFileSync(path.join(repo, '.evidence/m/4/A-2/shots/AC-1.png'), 'not an image');
    expect(readScreenshot(repo, '.evidence/m/4/A-2/shots/AC-1.png')).toBeUndefined();
  });
});
