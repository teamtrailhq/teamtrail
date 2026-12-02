import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runnerFlows } from '../src/verification/runnerFlows';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(24, 3)]);
let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'tt-runnerflows-'));
  mkdirSync(root, { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (report: Parameters<typeof runnerFlows>[0]['report'], asked = ['AC-1', 'AC-2']) =>
  runnerFlows({ root, mapId: 'm', ticketId: '4', attemptId: 'A-2', runner: 'Teamtrail Cloud', asked, report });

describe("a runner's user flows", () => {
  it('keeps what was asked, in order, each once, with a PNG screenshot stored and hashed', () => {
    const f = read({
      checks: [],
      flows: [
        { criterion: 'AC-2', passed: false, step: 3, error: 'Error: not\nfound', durationMs: 40 },
        { criterion: 'AC-9', passed: true, durationMs: 1 },
        {
          criterion: 'AC-1',
          passed: true,
          durationMs: 20.4,
          shot: { type: 'image/png', data: PNG.toString('base64') },
        },
        { criterion: 'AC-1', passed: false, durationMs: 1 },
      ],
    });
    expect(f.notRun).toBeUndefined();
    expect(f.results.map((r) => [r.criterion, r.status, r.step, r.error, r.durationMs])).toEqual([
      ['AC-1', 'passed', undefined, undefined, 20],
      ['AC-2', 'failed', 3, 'Error: not found', 40],
    ]);
    expect(f.results[0].shot).toMatchObject({ by: 'teamtrail', file: '.evidence/m/4/A-2/shots/flow-AC-1.png' });
  });

  it("drops a screenshot that isn't a PNG, and a step out of range", () => {
    const svg = Buffer.from('<svg onload="x()"/>').toString('base64');
    const f = read({
      checks: [],
      flows: [{ criterion: 'AC-1', passed: false, step: 99, durationMs: 1, shot: { type: 'image/png', data: svg } }],
    });
    expect(f.results[0]).toEqual({
      criterion: 'AC-1',
      status: 'failed',
      durationMs: 1,
      error: 'the runner said it failed',
    });
  });

  it('says why nothing was walked: the runner reason, or that it walked none', () => {
    expect(read({ checks: [], flowsNotRun: 'no browser in the image' })).toEqual({
      results: [],
      notRun: 'no browser in the image',
    });
    expect(read({ checks: [] })).toEqual({ results: [], notRun: "Teamtrail Cloud didn't walk the user flows" });
  });
});
