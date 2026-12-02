import type { ReadinessFinding } from '../model/readiness';
import { folderLabel } from './folderLabel';
import type { ReadinessInput } from './types';

const where = (input: ReadinessInput) => input.probes?.where ?? 'on this machine';

/**
 * What stops Teamtrail walking user flows: criteria have flows but `app` doesn't say how to start the app, or it does
 * and Playwright or a browser isn't there. Warnings only: the `user-flows` gate decides what an unwalked criterion
 * holds. Nothing is installed: the commands are for the person to run.
 */
export function appFindings(input: ReadinessInput): ReadinessFinding[] {
  const app = input.config?.app;
  const flows = input.flows ?? 0;
  if (!app && !flows) return [];
  if (!app)
    return [
      {
        id: 'app-none',
        kind: 'app',
        level: 'warns',
        text: "Criteria have user flows, but Teamtrail doesn't know how to start the app",
        why: `${flows} criteria with a flow; verification.json has no app`,
        howTo: ['Settings → Verification → Run the app: the start command and where it answers'],
      },
    ];
  const probes = input.probes;
  if (!probes) return [];
  const folder = folderLabel(app.cwd ?? '');
  const out: ReadinessFinding[] = [];
  if (probes.playwright === false)
    out.push({
      id: 'app-playwright',
      kind: 'app',
      level: 'warns',
      unit: app.cwd ?? '',
      text: `Playwright isn't installed in ${folder}, so user flows can't be walked`,
      why: `no node_modules/.bin/playwright with @playwright/test from ${folder} up to the repo's root`,
      howTo: ['npm install --save-dev @playwright/test'],
    });
  if (!probes.browser.found)
    out.push({
      id: 'app-browser',
      kind: 'app',
      level: 'warns',
      text: `No browser ${where(input)} to walk user flows in`,
      why: 'no Chrome, Chromium or Edge, and no browsers Playwright downloaded',
      howTo: ['npx playwright install chromium'],
    });
  return out;
}
