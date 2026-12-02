import { pathToFileURL } from 'node:url';
import { flowStepLine } from '../criteria/flowLine';
import type { FlowStep } from '../model/flow';

const j = (v: unknown) => JSON.stringify(v);

/** One step as Playwright code. Every value is a JSON literal: what an agent wrote is data, never code. */
function stepCode(s: FlowStep): string {
  switch (s.kind) {
    case 'goto':
      return `await page.goto(${j(s.path)});`;
    case 'click':
      return `await page.getByRole(${j(s.role)}, { name: ${j(s.name)} }).first().click();`;
    case 'fill':
      return `await page.getByLabel(${j(s.label)}).first().fill(${j(s.text)});`;
    case 'press':
      return `await page.keyboard.press(${j(s.key)});`;
    case 'expect-text':
      return `await expect(page.getByText(${j(s.text)}).first()).toBeVisible();`;
    case 'expect-url':
      return `await expect.poll(() => { const u = new URL(page.url()); return u.pathname + u.search; }).toBe(${j(s.path)});`;
    default: {
      const unknown: never = s;
      throw new Error(`unknown flow step ${(unknown as { kind?: string }).kind}`);
    }
  }
}

/**
 * The Playwright test for one criterion's flow: each step in its own `test.step` titled `step <n>: …`, so the report
 * names the step a failure stopped at, and a full-page screenshot to `shot` at the end whether it passed or not.
 * Written by Teamtrail from the confirmed steps; the project's own test files and config are never used.
 */
export function flowSpec(o: { criterion: string; steps: FlowStep[]; testModule: string; shot: string }): string {
  const steps = o.steps.map(
    (s, i) =>
      `    await test.step(${j(`step ${i + 1}: ${flowStepLine(s)}`)}, async () => {\n      ${stepCode(s)}\n    });`,
  );
  return [
    `import { test, expect } from ${j(pathToFileURL(o.testModule).href)};`,
    '',
    `test(${j(o.criterion)}, async ({ page }) => {`,
    '  try {',
    ...steps,
    '  } finally {',
    `    await page.screenshot({ path: ${j(o.shot)}, fullPage: true }).catch(() => {});`,
    '  }',
    '});',
    '',
  ].join('\n');
}
