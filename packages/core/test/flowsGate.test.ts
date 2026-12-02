import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { writeTicketCriteria } from '../src/criteria/criteriaStore';
import { withFlowsGate } from '../src/flows/flowsGate';
import type { GateMode } from '../src/model/gateMode';
import type { Ticket } from '../src/model/types';
import type { VerificationAttempt } from '../src/model/verification';
import { DEFAULT_CONFIG } from '../src/verification/config';
import { outcomeOf } from '../src/verification/outcome';

let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'tt-flowgate-'));
  mkdirSync(root, { recursive: true });
  writeTicketCriteria(root, { id: 'm', title: 'T' }, { id: '4', key: '#4' } as Ticket, {
    criteria: [
      {
        id: 'AC-1',
        kind: 'e2e',
        text: 'Walked',
        flow: [
          { kind: 'goto', path: '/' },
          { kind: 'expect-text', text: 'ok' },
        ],
      },
      { id: 'AC-2', kind: 'e2e', text: 'No flow written' },
      { id: 'AC-3', kind: 'unit', text: 'Not a user-visible one' },
    ],
  });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const attempt = (over: Partial<VerificationAttempt> = {}) =>
  ({
    v: 1,
    id: 'A-1',
    mapId: 'm',
    ticketId: '4',
    ticketKey: '#4',
    agent: 'claude-01',
    level: 'checks',
    checks: [],
    result: 'pass',
    flows: { results: [{ criterion: 'AC-1', status: 'passed', durationMs: 5 }] },
    ...over,
  }) as VerificationAttempt;

const config = (mode: GateMode) => ({ ...DEFAULT_CONFIG, gates: { ...DEFAULT_CONFIG.gates, 'user-flows': mode } });

describe('the user-flows gate', () => {
  it('observe (the default) notes the e2e criteria not walked and lets the pass through', () => {
    expect(DEFAULT_CONFIG.gates['user-flows']).toBe('observe');
    const a = withFlowsGate(root, attempt(), config('observe'));
    expect(a.userFlows).toEqual({ mode: 'observe', criteria: ['AC-2'] });
    expect(outcomeOf(a, 0, 3).to).toBe('done');
  });

  it('enforce holds the pass for the trail lead, saying which and why', () => {
    const a = withFlowsGate(
      root,
      attempt({ flows: { results: [], notRun: 'the app exited (code 1)' } }),
      config('enforce'),
    );
    const o = outcomeOf(a, 0, 3);
    expect(o.to).toBe('blocked');
    expect(o.reason).toBe("A-1 passed, but AC-1, AC-2 weren't walked by Teamtrail (the app exited (code 1))");
  });

  it('nothing when every e2e criterion was walked, when off, or on a failed attempt', () => {
    const all = attempt({
      flows: {
        results: [
          { criterion: 'AC-1', status: 'passed', durationMs: 1 },
          { criterion: 'AC-2', status: 'passed', durationMs: 1 },
        ],
      },
    });
    expect(withFlowsGate(root, all, config('enforce')).userFlows).toBeUndefined();
    expect(withFlowsGate(root, attempt(), config('off')).userFlows).toBeUndefined();
    expect(withFlowsGate(root, attempt({ result: 'fail' }), config('enforce')).userFlows).toBeUndefined();
  });
});
