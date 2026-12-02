const j = (v: unknown) => JSON.stringify(v);

/**
 * Teamtrail's own Playwright config for one run: its spec folder only, one worker, no retries (a flow that passes only
 * on retry proves nothing), Chromium, the app's address as the base URL, the JSON report to `report`. The project's
 * playwright.config is never read: an agent could have changed it.
 */
export function flowConfig(o: {
  testDir: string;
  baseURL: string;
  report: string;
  outputDir: string;
  timeoutMs: number;
  /** A system Chrome to use when Playwright's own browsers aren't installed. */
  executablePath?: string;
}): string {
  const launch = o.executablePath ? `, launchOptions: { executablePath: ${j(o.executablePath)} }` : '';
  return [
    'export default {',
    `  testDir: ${j(o.testDir)},`,
    "  testMatch: '*.flow.mjs',",
    '  workers: 1,',
    '  retries: 0,',
    `  timeout: ${o.timeoutMs},`,
    `  outputDir: ${j(o.outputDir)},`,
    `  reporter: [['json', { outputFile: ${j(o.report)} }]],`,
    `  use: { baseURL: ${j(o.baseURL)}, browserName: 'chromium', trace: 'off', video: 'off'${launch} },`,
    '};',
    '',
  ].join('\n');
}
