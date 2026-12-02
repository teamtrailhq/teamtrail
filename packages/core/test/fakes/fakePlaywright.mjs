#!/usr/bin/env node
// A stand-in for Playwright's CLI in tests: reads Teamtrail's generated config and flow files, "walks" each flow by
// fetching pages from the real app (goto, expect-text, expect-url only), writes Playwright's JSON report shape and a
// tiny PNG per flow. No browser.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const config = readFileSync(process.argv[process.argv.indexOf('--config') + 1], 'utf8');
const pick = (key) => JSON.parse(new RegExp(`${key}: ("(?:[^"\\\\]|\\\\.)*")`).exec(config)[1]);
const testDir = pick('testDir');
const baseURL = pick('baseURL');
const report = /outputFile: ("(?:[^"\\]|\\.)*")/.exec(config)[1];
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

async function walk(spec) {
  const steps = [...spec.matchAll(/test\.step\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]));
  let page = { url: new URL(baseURL), text: '' };
  const done = [];
  for (const title of steps) {
    const [, rest] = /^step \d+: (.*)$/.exec(title);
    const [kind, arg] = [rest.split(' ')[0], JSON.parse(rest.slice(rest.indexOf('"')))];
    if (kind === 'goto') {
      const url = new URL(arg, baseURL);
      page = { url, text: await (await fetch(url)).text() };
    } else if (kind === 'expect-text' && !page.text.includes(arg)) {
      done.push({
        title,
        error: {
          message: `Error: expect(locator).toBeVisible() failed\n\nLocator: getByText(${JSON.stringify(arg)})\nError: element(s) not found`,
        },
      });
      return { status: 'failed', steps: done, error: done.at(-1).error };
    } else if (kind === 'expect-url' && page.url.pathname + page.url.search !== arg) {
      done.push({ title, error: { message: `Error: expected ${arg}` } });
      return { status: 'failed', steps: done, error: done.at(-1).error };
    }
    done.push({ title });
  }
  return { status: 'passed', steps: done };
}

const specs = [];
for (const file of readdirSync(testDir)
  .filter((f) => f.endsWith('.flow.mjs'))
  .sort()) {
  const spec = readFileSync(path.join(testDir, file), 'utf8');
  const title = JSON.parse(/test\(("(?:[^"\\]|\\.)*"), async/.exec(spec)[1]);
  const shot = JSON.parse(/screenshot\(\{ path: ("(?:[^"\\]|\\.)*")/.exec(spec)[1]);
  const result = await walk(spec);
  writeFileSync(shot, PNG);
  specs.push({ title, tests: [{ results: [{ ...result, duration: 12 }] }] });
}
writeFileSync(JSON.parse(report), JSON.stringify({ suites: [{ title: 'flows', specs }] }));
process.exit(specs.every((s) => s.tests[0].results[0].status === 'passed') ? 0 : 1);
