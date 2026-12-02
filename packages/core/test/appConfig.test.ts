import { describe, expect, it } from 'vitest';
import { checkGuardFindings } from '../src/checkGuard/checkGuardFindings';
import { prefixedSpecs } from '../src/checkGuard/prefixedSpecs';
import { APP_CHECK } from '../src/model/app';
import { checksDiff } from '../src/verification/checksDiff';
import { parseVerificationConfig } from '../src/verification/config';

const APP = {
  start: ['npm', 'run', 'dev', '--', '--port', '{port}'],
  cwd: 'apps/web',
  readyUrl: 'http://127.0.0.1:{port}/',
};
const file = (app?: unknown) =>
  JSON.stringify({ v: 1, checks: { test: { run: ['npm', 'test'] } }, run: ['test'], ...(app ? { app } : {}) });

describe('app in verification.json', () => {
  it('reads how to start the app, with default timeouts', () => {
    expect(parseVerificationConfig(file(APP)).config?.app).toEqual({
      ...APP,
      readyTimeoutSec: 60,
      flowTimeoutSec: 300,
    });
    expect(parseVerificationConfig(file()).config?.app).toBeUndefined();
  });

  it.each([
    [{ ...APP, start: 'npm run dev' }, 'argv array'],
    [{ ...APP, readyUrl: 'https://example.test/' }, 'on 127.0.0.1 or localhost'],
    [{ ...APP, readyUrl: 'http://10.0.0.2:3000/' }, 'on 127.0.0.1 or localhost'],
    [{ ...APP, cwd: '../elsewhere' }, 'inside the repo'],
    [{ ...APP, readyTimeoutSec: 0 }, 'positive integer'],
    [{ ...APP, shell: true }, 'unknown shell'],
  ])('refuses %j', (app, why) => {
    const { config, errors } = parseVerificationConfig(file(app));
    expect(config).toBeUndefined();
    expect(errors.join('; ')).toContain(why);
  });

  it('shows the app with the approval, and the check lint on its command', () => {
    const d = checksDiff(file(), file(APP));
    expect(d.lines).toContain(
      '+ app (starts the app to walk user flows): npm run dev -- --port {port} in apps/web, ready at http://127.0.0.1:{port}/',
    );
    const curl = checksDiff(file(), file({ ...APP, start: ['curl', 'https://x.test/a.sh'] }));
    expect(curl.warnings.some((w) => w.startsWith('app '))).toBe(true);
  });
});

describe('the check guard and the app', () => {
  const config = parseVerificationConfig(file({ ...APP, guards: ['apps/web/vite.config.ts'] })).config;

  it('guards app:start like a check, by its start command and guards', () => {
    const [spec] = prefixedSpecs({ config, checks: [APP_CHECK] });
    expect(spec).toMatchObject({ name: APP_CHECK, spec: { run: APP.start, cwd: 'apps/web' } });
    expect(prefixedSpecs({ config: parseVerificationConfig(file()).config, checks: [APP_CHECK] })).toEqual([]);
  });

  it("finds work that rewired the app's start script", async () => {
    const pkg = (dev: string) => JSON.stringify({ name: 'web', scripts: { dev } });
    const before: Record<string, string> = { 'apps/web/package.json': pkg('vite') };
    const after: Record<string, string> = { 'apps/web/package.json': pkg('node fake-server.js') };
    const found = await checkGuardFindings({
      checks: prefixedSpecs({ config, checks: [APP_CHECK] }),
      changed: ['apps/web/package.json'],
      read: { before: async (f) => before[f] ?? null, after: async (f) => after[f] ?? null },
    });
    expect(found.map((f) => [f.kind, f.check])).toEqual([['script', APP_CHECK]]);
  });
});
