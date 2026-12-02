import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

/** The test API's module, by package: `@playwright/test`, else `playwright`'s own `test` entry. */
const MODULES = ['node_modules/@playwright/test/index.mjs', 'node_modules/playwright/test.mjs'];

const inside = (root: string, f: string) => f === root || f.startsWith(root + path.sep);

/**
 * The project's own Playwright: its `playwright` bin and test module in the app's folder or a folder above it, up to
 * the repo's root, both real files inside the repo. Teamtrail never downloads it (no `npx`). Undefined when the
 * project has none installed.
 */
export function playwrightInstall(repoRoot: string, cwd: string): { bin: string; testModule: string } | undefined {
  const root = realpathSync(repoRoot);
  for (let dir = realpathSync(cwd); inside(root, dir); dir = path.dirname(dir)) {
    const bin = path.join(dir, 'node_modules', '.bin', process.platform === 'win32' ? 'playwright.cmd' : 'playwright');
    const module = MODULES.map((m) => path.join(dir, m)).find(existsSync);
    if (existsSync(bin) && module) {
      const real = realpathSync(module);
      if (inside(root, real)) return { bin, testModule: real };
    }
    if (dir === root) break;
  }
  return undefined;
}
