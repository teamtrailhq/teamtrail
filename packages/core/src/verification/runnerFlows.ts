import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { MAX_SCREENSHOT_BYTES, sniffImage } from '../criteria/screenshots';
import { keepShot } from '../flows/keepShot';
import type { AttemptFlows, FlowResult } from '../model/flowResult';
import type { RunnerFlowResult, RunnerReport } from './checkRunner';
import { evidencePaths } from './evidenceStore';
import { redact } from './redact';

const MAX_BASE64 = Math.ceil((MAX_SCREENSHOT_BYTES * 4) / 3) + 4;
const line = (s: unknown) => redact(String(s).replace(/\s+/g, ' ').trim()).slice(0, 300);

/** The runner's screenshot, kept only when it is a PNG within the limit, written where a local walk would write it. */
function shotOf(o: { root: string; rel: string; r: RunnerFlowResult }) {
  const data = o.r.shot?.data;
  if (typeof data !== 'string' || data.length > MAX_BASE64) return undefined;
  const bytes = Buffer.from(data, 'base64');
  if (bytes.length > MAX_SCREENSHOT_BYTES || sniffImage(bytes) !== 'image/png') return undefined;
  const file = `${o.rel}/shots/flow-${o.r.criterion}.png`;
  mkdirSync(path.join(o.root, o.rel, 'shots'), { recursive: true });
  writeFileSync(path.join(o.root, file), bytes, { flag: 'wx' });
  return keepShot(o.root, file, o.r.criterion);
}

function resultOf(o: { root: string; rel: string; r: RunnerFlowResult }): FlowResult {
  const { r } = o;
  const step = Number.isInteger(r.step) && r.step! > 0 && r.step! <= 30 ? r.step : undefined;
  const shot = shotOf(o);
  return {
    criterion: r.criterion,
    status: r.passed === true ? 'passed' : 'failed',
    durationMs: Number.isFinite(r.durationMs) && r.durationMs >= 0 ? Math.round(r.durationMs) : 0,
    ...(r.passed !== true && step ? { step } : {}),
    ...(r.passed !== true ? { error: r.error ? line(r.error) : 'the runner said it failed' } : {}),
    ...(shot ? { shot } : {}),
  };
}

/**
 * The user flows a runner reports, as this machine keeps them: only criteria that were asked, each once, in the
 * order asked; a screenshot only when it is a PNG within 4 MB (stored with its hash, flows/keepShot.ts); every string
 * redacted and cut to one line. A runner that walked nothing says why, or is said to have walked nothing.
 */
export function runnerFlows(o: {
  root: string;
  mapId: string;
  ticketId: string;
  attemptId: string;
  runner: string;
  asked: string[];
  report: RunnerReport;
}): AttemptFlows {
  const rel = evidencePaths.logs(o.mapId, o.ticketId, o.attemptId);
  const given = Array.isArray(o.report.flows) ? o.report.flows : [];
  const results = o.asked.flatMap((criterion) => {
    const r = given.find((g) => g && g.criterion === criterion);
    return r ? [resultOf({ root: o.root, rel, r })] : [];
  });
  if (results.length) return { results };
  const why = o.report.flowsNotRun ? line(o.report.flowsNotRun) : `${o.runner} didn't walk the user flows`;
  return { results: [], notRun: why };
}
