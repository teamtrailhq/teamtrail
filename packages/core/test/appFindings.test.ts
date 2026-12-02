import { describe, expect, it } from 'vitest';
import type { LocalProbes } from '../src/model/readiness';
import { appFindings } from '../src/readiness/appFindings';
import type { ReadinessInput } from '../src/readiness/types';
import { DEFAULT_CONFIG } from '../src/verification/config';

const APP = {
  start: ['npm', 'run', 'dev'],
  readyUrl: 'http://127.0.0.1:{port}/',
  readyTimeoutSec: 60,
  flowTimeoutSec: 300,
  cwd: 'apps/web',
};
const probes = (over: Partial<LocalProbes> = {}): LocalProbes => ({
  programs: {},
  toolchains: {},
  installed: {},
  browser: { found: true },
  services: {},
  variables: { passed: [], withheld: [] },
  playwright: true,
  ...over,
});
const input = (o: { app?: boolean; flows?: number; probes?: LocalProbes }) =>
  ({
    config: { ...DEFAULT_CONFIG, ...(o.app ? { app: APP } : {}) },
    flows: o.flows,
    probes: o.probes,
  }) as ReadinessInput;

describe('readiness for user flows', () => {
  it('flows but no app: says how to set it', () => {
    expect(appFindings(input({ flows: 3 }))).toMatchObject([
      { id: 'app-none', level: 'warns', why: '3 criteria with a flow; verification.json has no app' },
    ]);
  });

  it('an app with Playwright and a browser here: nothing; without them, the commands to run', () => {
    expect(appFindings(input({ app: true, flows: 1, probes: probes() }))).toEqual([]);
    const found = appFindings(input({ app: true, probes: probes({ playwright: false, browser: { found: false } }) }));
    expect(found.map((f) => [f.id, f.howTo])).toEqual([
      ['app-playwright', ['npm install --save-dev @playwright/test']],
      ['app-browser', ['npx playwright install chromium']],
    ]);
    expect(found[0].text).toBe("Playwright isn't installed in apps/web, so user flows can't be walked");
  });

  it('nothing without flows or an app, and nothing about the machine without probes', () => {
    expect(appFindings(input({}))).toEqual([]);
    expect(appFindings(input({ app: true }))).toEqual([]);
  });
});
