import type { AppSpec } from '../model/app';
import type { ChangedFile } from '../model/evidence';
import type { FlowStep } from '../model/flow';
import type { CheckSpec } from '../model/verification';

/** One check a runner is asked to run: the name and the command as the approved config defines it. */
export interface RunnerCheck {
  name: string;
  spec: CheckSpec;
}

/** What a runner is asked: a remote agent's completion of one ticket, with the approved checks to run. */
export interface CheckRunJob {
  mapId: string;
  ticketId: string;
  ticketKey: string;
  attemptId: string;
  /** In order; run them all within `totalTimeoutSec` (stop at the first failure when `failFast`). */
  checks: RunnerCheck[];
  totalTimeoutSec: number;
  failFast: boolean;
  /** Who is behind the agent (`token:<id>`): the runner finds the agent's work from it. */
  origin?: string;
  /** The pull request the agent named, and the files it says it changed: its word, for the runner to check. */
  pr?: number;
  declaredPaths?: string[];
  /**
   * User flows to walk once every check passed (model/flow.ts): start the app as `app` says where the work is, on a
   * free port (`{port}`, also `PORT`), walk each criterion's steps in a browser, take a full-page PNG at the end, stop
   * the app, and report each in `flows`. Steps are data: a runner turns them into browser actions itself and never
   * runs them as code. A runner that can't walk them leaves `flows` out and may say why in `flowsNotRun`.
   */
  flows?: RunnerFlows;
  signal?: AbortSignal;
}

/** What a runner walks: how the app starts, and each confirmed criterion's steps. */
export interface RunnerFlows {
  app: AppSpec;
  flows: { criterion: string; steps: FlowStep[] }[];
}

/** One flow as the runner walked it. */
export interface RunnerFlowResult {
  criterion: string;
  passed: boolean;
  /** The step it stopped at, 1-based, when it failed at one. */
  step?: number;
  /** What the browser said, one line. */
  error?: string;
  durationMs: number;
  /** The screenshot taken at the end of the flow: a PNG, base64, at most 4 MB. */
  shot?: { type: string; data: string };
}

/** One check as the runner ran it. */
export interface RunnerCheckResult {
  name: string;
  exitCode: number | null;
  signal?: string;
  timedOut: boolean;
  durationMs: number;
  /** The command could not start. */
  error?: string;
  /** The output, or its end: the engine keeps its last lines, redacted, and writes it as the check's log. */
  output: string;
}

/** The runner's report: the checks it ran, on which commit, and what changed there. */
export interface RunnerReport {
  checks: RunnerCheckResult[];
  /** The commit the checks ran on and the base it was compared with; absent when the work couldn't be found. */
  git?: {
    head: string;
    branch: string | null;
    base: { head: string | null; branch: string | null };
    changed: ChangedFile[];
  };
  /** Why nothing could run (no work found, the runner failed): the attempt is then an error for a human. */
  error?: string;
  /** For a run with `contains`: those of the commits asked for that the commit it ran on contains. */
  contains?: string[];
  /** The user flows it walked, when the job asked for them (`flows`); only those asked count. */
  flows?: RunnerFlowResult[];
  /** Why it walked none of the flows asked: the app didn't start, no browser. */
  flowsNotRun?: string;
}

/** What a runner is asked for checks on main: the approved checks on the default branch's head, before work starts. */
export interface MainRunJob {
  /** Names the run (`.evidence/_main/runs/<runId>.json`). */
  runId: string;
  /** The default branch as this checkout knows it: a hint, the runner reads the repository's own. */
  branch?: string;
  /**
   * The commit to run on, exactly, when this checkout knows one: the runner checks out that commit (fetching it if it
   * must), refuses with a reason one that isn't in the default branch's history, and reports it as `git.head`. A
   * report on another commit counts as couldn't run. Without it, the runner uses the default branch's head.
   */
  commit?: string;
  /** In order, as for a completion. */
  checks: RunnerCheck[];
  totalTimeoutSec: number;
  failFast: boolean;
  /**
   * A trail verified together (trailChecks/): the merges of its tickets, which the commit run on must contain. Run on
   * the default branch's head that holds them, and list in the report's `contains` the ones it does.
   */
  contains?: string[];
  signal?: AbortSignal;
}

/**
 * A check runner an embedding server provides: it runs a remote agent's approved checks where that agent's work is
 * (its pushed commit), since this checkout doesn't hold it. Only the server's own code sets one, never an agent; the
 * engine checks what it reports against what it asked before grading (runnerGraded.ts).
 */
export interface CheckRunner {
  /** Shown on the attempt and the proof: who ran the checks. */
  name: string;
  /**
   * False when the server embedding the engine holds no checkout of the work (a hosted engine, whose folder may sit
   * inside an unrelated git clone): checks on main and a trail's combined run then never name a commit from local
   * git, and the runner takes the default branch's head. Left out, this checkout's default branch is named.
   */
  holdsCode?: boolean;
  run(job: CheckRunJob): Promise<RunnerReport>;
  /**
   * Runs the approved checks on the default branch's head (mainChecks/). The report's `git.head` is the commit they
   * ran on; `changed` is ignored. Without it, checks on main are unavailable while this runner is in use.
   */
  runMain?(job: MainRunJob): Promise<RunnerReport>;
  /**
   * A file's text at a commit where the work is (the report's base or head): `null` when the commit has no such file,
   * undefined when it can't tell. The check guard reads scripts, configs and tests through it (checkGuard/); without
   * it, it reads this checkout's git, and a file it needs and can't read holds the pass for the human.
   */
  read?(o: { commit: string; path: string }): Promise<string | null | undefined>;
}
