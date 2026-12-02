import { describe, expect, it } from 'vitest';
import type { VerificationConfig } from '../src/model/verification';
import { repoReadiness } from '../src/readiness/repoReadiness';
import { detectRepoProfile, suggestChecks } from '../src/repoProfile';
import { DEFAULT_CONFIG } from '../src/verification/config';
import { profileRepoFiles } from './fakes/profileRepoFiles';

function config(checks: Record<string, { run: string[]; cwd?: string }>): VerificationConfig {
  const specs = Object.fromEntries(Object.entries(checks).map(([n, c]) => [n, { ...c, timeoutSec: 600 }]));
  return { ...DEFAULT_CONFIG, checks: specs, run: Object.keys(checks) };
}

async function staticOf(checks: Record<string, { run: string[]; cwd?: string }>) {
  const profile = await detectRepoProfile(profileRepoFiles('node-npm-workspaces'));
  const r = repoReadiness({
    profile,
    approval: { state: 'approved', waiting: false, hash: 'sha256:base' },
    config: config(checks),
    screening: [],
    suggestions: suggestChecks(profile),
    now: 0,
  });
  return r.findings.filter((f) => f.kind === 'static');
}

const UI_TEST = { 'ui-test': { run: ['npm', 'test'], cwd: 'packages/ui' } };

describe('repo readiness: lint and types', () => {
  it('a unit whose tests are checked but not its typecheck: advice, with its own command as the fix', async () => {
    const [f, ...rest] = await staticOf(UI_TEST);
    expect(rest).toEqual([]);
    expect(f).toMatchObject({
      id: 'static:packages/ui',
      level: 'info',
      text: "No check runs packages/ui's typecheck",
      fix: {
        kind: 'add-checks',
        checks: [{ name: 'ui-typecheck', run: ['npm', 'run', 'typecheck'], cwd: 'packages/ui' }],
      },
    });
    expect(f.why).toContain('package.json scripts.typecheck');
  });

  it('nothing once a check runs its typecheck, or the project runs an all-in-one check there', async () => {
    expect(
      await staticOf({ ...UI_TEST, 'ui-typecheck': { run: ['npm', 'run', 'typecheck'], cwd: 'packages/ui' } }),
    ).toEqual([]);
    expect(await staticOf({ ...UI_TEST, all: { run: ['npm', 'run', 'check'], cwd: 'packages/ui' } })).toEqual([]);
    expect(
      await staticOf({ ...UI_TEST, types: { run: ['npx', '--no', 'tsc', '--noEmit'], cwd: 'packages/ui' } }),
    ).toEqual([]);
  });

  it('says nothing about a unit no check covers: that is the unit finding', async () => {
    const found = await staticOf({ 'web-test': { run: ['npm', 'test'], cwd: 'apps/web' } });
    expect(found.map((f) => f.id)).toEqual(['static:apps/web']);
    expect(found[0].text).toBe("No check runs apps/web's lint");
  });
});
