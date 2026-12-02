import { readFileSync } from 'node:fs';
import { redact } from '../verification/redact';

/** The parts of Playwright's JSON report Teamtrail reads. */
interface ReportStep {
  title?: string;
  error?: { message?: string };
  steps?: ReportStep[];
}
interface ReportSuite {
  suites?: ReportSuite[];
  specs?: {
    title?: string;
    tests?: {
      results?: { status?: string; duration?: number; error?: { message?: string }; steps?: ReportStep[] }[];
    }[];
  }[];
}

export interface FlowOutcome {
  criterion: string;
  passed: boolean;
  step?: number;
  error?: string;
  durationMs: number;
}

/** Terminal colour codes Playwright puts in error messages. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

/**
 * Playwright's error in one line: its first line, then what it looked for and why it stopped when it says
 * (`… failed · getByText('Release 9.0').first() · element(s) not found`), colours removed, redacted, 300 characters.
 */
function firstLine(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const lines = redact(s.replace(ANSI, ''))
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const locator = lines
    .find((l) => l.startsWith('Locator:'))
    ?.slice(8)
    .trim();
  const why = lines
    .slice(1)
    .find((l) => l.startsWith('Error:'))
    ?.slice(6)
    .trim();
  return [lines[0]?.replace(/^Error:\s*/, ''), locator, why].filter(Boolean).join(' · ').slice(0, 300) || undefined;
}

/** The step a failure stopped at, from its `step <n>:` title. */
function failedStep(steps: ReportStep[] = []): number | undefined {
  const hit = steps.find((s) => s.error && /^step \d+:/.test(s.title ?? ''));
  return hit ? Number(/^step (\d+):/.exec(hit.title!)![1]) : undefined;
}

function* specs(s: ReportSuite): Generator<NonNullable<ReportSuite['specs']>[number]> {
  yield* s.specs ?? [];
  for (const child of s.suites ?? []) yield* specs(child);
}

type Spec = NonNullable<ReportSuite['specs']>[number];

/** One spec's last result: passed, or failed at a step with its first line of error. */
function outcomeOf(criterion: string, spec: Spec): FlowOutcome {
  const result = spec.tests?.[0]?.results?.at(-1);
  const passed = result?.status === 'passed';
  const step = passed ? undefined : failedStep(result?.steps);
  const error = passed
    ? undefined
    : (firstLine(result?.error?.message) ?? `ended ${result?.status ?? 'without a result'}`);
  return {
    criterion,
    passed,
    durationMs: result?.duration ?? 0,
    ...(step ? { step } : {}),
    ...(error ? { error } : {}),
  };
}

/**
 * Each criterion's flow as Playwright's JSON report has it: passed, or failed at a step with its first line of error.
 * Only the criteria asked for count, each once; anything else in the report is ignored. Undefined when the report is
 * missing or isn't JSON.
 */
export function readFlowReport(file: string, asked: string[]): FlowOutcome[] | undefined {
  let report: ReportSuite;
  try {
    report = JSON.parse(readFileSync(file, 'utf8')) as ReportSuite;
  } catch {
    return undefined;
  }
  const out = new Map<string, FlowOutcome>();
  for (const spec of specs(report)) {
    const criterion = spec.title ?? '';
    if (!asked.includes(criterion) || out.has(criterion)) continue;
    out.set(criterion, outcomeOf(criterion, spec));
  }
  return asked.flatMap((c) => (out.has(c) ? [out.get(c)!] : []));
}
