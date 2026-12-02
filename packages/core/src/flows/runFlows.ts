import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Criterion } from '../criteria/criteria';
import type { AppSpec } from '../model/app';
import type { AttemptFlows, FlowResult } from '../model/flowResult';
import { findBrowser } from '../readiness/findBrowser';
import { evidencePaths } from '../verification/evidenceStore';
import { confinedCwd, runCheck } from '../verification/runCheck';
import { flowConfig } from './flowConfig';
import { flowSpec } from './flowSpec';
import { freePort } from './freePort';
import { keepShot } from './keepShot';
import { playwrightInstall } from './playwrightInstall';
import { readFlowReport, type FlowOutcome } from './readFlowReport';
import { startApp, withPort } from './startApp';
import { waitReady } from './waitReady';

export interface FlowRun {
  /** The tracker root, where evidence is kept. */
  root: string;
  /** Where the work is: the worktree the checks ran in. */
  repoRoot: string;
  mapId: string;
  ticketId: string;
  attemptId: string;
  app: AppSpec;
  /** The ticket's confirmed criteria; those with a flow are walked. */
  criteria: Criterion[];
  envNames?: string[];
  signal?: AbortSignal;
}

/**
 * The browser: a Chrome, Chromium or Edge this machine has as a file (findBrowser.ts), else Playwright's own browsers,
 * which it finds by itself. Nothing is downloaded.
 */
function systemChrome(): string | undefined {
  const where = findBrowser(process.env).where;
  return where && statSync(where, { throwIfNoEntry: false })?.isFile() ? where : undefined;
}

function results(o: FlowRun, outcomes: FlowOutcome[], shotRel: (c: string) => string): FlowResult[] {
  return outcomes.map((r) => {
    const shot = keepShot(o.root, shotRel(r.criterion), r.criterion);
    return {
      criterion: r.criterion,
      status: r.passed ? 'passed' : 'failed',
      durationMs: r.durationMs,
      ...(r.step ? { step: r.step } : {}),
      ...(r.error ? { error: r.error } : {}),
      ...(shot ? { shot } : {}),
    };
  });
}

/**
 * Walks the confirmed criteria's user flows in the running app: the project's own Playwright (never downloaded),
 * the app started on a free port in the work's worktree, Teamtrail's generated tests and config in the attempt's
 * evidence folder, the app stopped afterwards whatever happened. Each flow passes or fails at a step, with the
 * screenshot Teamtrail took; when none could be walked, `notRun` says why. Never throws for the app's sake.
 */
export async function runFlows(o: FlowRun): Promise<AttemptFlows> {
  const walk = o.criteria.filter((c) => c.flow?.length);
  const cwd = confinedCwd(o.repoRoot, o.app.cwd);
  if (!cwd) return { results: [], notRun: `app.cwd "${o.app.cwd}" is not a folder inside the repo` };
  const install = playwrightInstall(o.repoRoot, cwd);
  if (!install) return { results: [], notRun: 'Playwright is not installed in this project (@playwright/test)' };
  const rel = `${evidencePaths.logs(o.mapId, o.ticketId, o.attemptId)}`;
  const dir = path.join(o.root, rel, 'flows');
  const shotRel = (c: string) => `${rel}/shots/flow-${c}.png`;
  mkdirSync(dir, { recursive: true });
  mkdirSync(path.join(o.root, rel, 'shots'), { recursive: true });
  const port = await freePort();
  const appLog = `${rel}/app.log`;
  const app = startApp({
    app: o.app,
    repoRoot: o.repoRoot,
    port,
    logFile: path.join(o.root, appLog),
    envNames: o.envNames,
  });
  if (typeof app === 'string') return { results: [], notRun: app, port, appLog };
  try {
    const url = withPort(o.app.readyUrl, port);
    const notReady = await waitReady({ url, timeoutMs: o.app.readyTimeoutSec * 1000, exited: app.exited });
    if (notReady) return { results: [], notRun: notReady, port, appLog };
    for (const c of walk)
      writeFileSync(
        path.join(dir, `${c.id}.flow.mjs`),
        flowSpec({
          criterion: c.id,
          steps: c.flow!,
          testModule: install.testModule,
          shot: path.join(o.root, shotRel(c.id)),
        }),
      );
    const config = path.join(dir, 'playwright.config.mjs');
    const report = path.join(dir, 'report.json');
    const timeoutMs = o.app.flowTimeoutSec * 1000;
    const chrome = systemChrome();
    writeFileSync(
      config,
      flowConfig({
        testDir: dir,
        baseURL: url,
        report,
        outputDir: path.join(dir, 'out'),
        timeoutMs,
        ...(chrome ? { executablePath: chrome } : {}),
      }),
    );
    const ran = await runCheck(
      'flows',
      {
        run: [install.bin, 'test', '--config', config],
        timeoutSec: o.app.flowTimeoutSec,
        ...(o.app.cwd ? { cwd: o.app.cwd } : {}),
      },
      { repoRoot: o.repoRoot, logDir: path.join(o.root, rel), logRel: rel, signal: o.signal, envNames: o.envNames },
    );
    const outcomes = readFlowReport(
      report,
      walk.map((c) => c.id),
    );
    if (!outcomes?.length)
      return {
        results: [],
        notRun: `Playwright ran but reported no flows: ${ran.error ?? ran.tail.split('\n').at(-1) ?? ''}`.trim(),
        port,
        appLog,
      };
    return { results: results(o, outcomes, shotRel), port, appLog };
  } finally {
    await app.stop();
  }
}
