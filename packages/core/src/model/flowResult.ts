import type { AttemptScreenshot } from './screenshot';

/** How one criterion's user flow went when Teamtrail walked it. */
export interface FlowResult {
  criterion: string;
  status: 'passed' | 'failed';
  /** The step it stopped at, 1-based, when it failed at one. */
  step?: number;
  /** What Playwright said, one line, redacted. */
  error?: string;
  durationMs: number;
  /** The screenshot Teamtrail took at the end of the flow, passed or failed. */
  shot?: AttemptScreenshot;
}

/** The user flows of one completion: what ran, or why none could. */
export interface AttemptFlows {
  results: FlowResult[];
  /** Why the flows weren't walked (no app set, it didn't start, no Playwright here), when they weren't. */
  notRun?: string;
  /** The app's port for this run, and its log relative to the tracker root. */
  port?: number;
  appLog?: string;
}
