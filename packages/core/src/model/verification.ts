import type { CriteriaResult } from '../criteria/criteria';
import type { AppSpec } from './app';
import type { AttemptGuard } from './checkGuard';
import type { OutOfScopeCheck } from './checkScope';
import type { WaivedCheck } from './checkWaiver';
import type { CodeReviewPass } from './codeReview';
import type { AttemptRule, DiffRule } from './diffRule';
import type { GitEvidence } from './evidence';
import type { AttemptFlaky } from './flaky';
import type { AttemptFlows } from './flowResult';
import type { GateModes } from './gateMode';
import type { AttemptGuide, ChecklistAnswer, GuideAnswers } from './guide';
import type { VerificationLevel } from './lifecycle';
import type { AttemptScreenshot } from './screenshot';
import type { SetupSpec } from './setup';
import type { TicketType } from './types';

export type { AttemptScreenshot, ScreenshotType } from './screenshot';

export type { OutOfScopeCheck } from './checkScope';
export type { AttemptRule, DiffRule, HeldRules, RuleAnswer, RuleWaiver, RuleWaiverEntry } from './diffRule';
export type { SetupOutcome, SetupSpec, SetupStepResult } from './setup';

/** One configured command. `run` is an argv array, never a shell string. */
export interface CheckSpec {
  run: string[];
  /** Seconds before the whole process group is killed. */
  timeoutSec: number;
  /** Relative to the repo root; must stay inside it. */
  cwd?: string;
  /**
   * Repo-relative globs of files the check depends on beyond what the check guard reads from its command (fixtures,
   * helpers its scripts import): a completion that changes one doesn't count as passing it (checkGuard/).
   */
  guards?: string[];
  /**
   * Repo-relative globs of the files this check is about, for a monorepo: a completion whose changed files are all
   * outside them, and touch no shared file, doesn't run it (verification/pathScope.ts). Checks on main and a trail's
   * combined run still run it. Without `paths` a check runs on every completion.
   */
  paths?: string[];
}

/** `.teamtrail/verification.json`: the only source of commands Teamtrail runs. */
export interface VerificationConfig {
  v: 1;
  /** Level for new trails (`checks` when the file leaves it out). Existing trails keep their own level (none means off). */
  default: VerificationLevel;
  /** Ticket types the trail level applies to; decision tickets stay off unless listed. */
  appliesTo: TicketType[];
  checks: Record<string, CheckSpec>;
  /** Frozen installs Teamtrail runs in the worktrees it prepares, before checks (model/setup.ts); none when absent. */
  setup?: Record<string, SetupSpec>;
  /** How to run the app user flows are walked in (model/app.ts); none when absent. */
  app?: AppSpec;
  /** Checks run on every completion, in order, unless a ticket names its own. */
  run: string[];
  failFast: boolean;
  /** Failed attempts before the ticket is blocked for a human instead of going back to rework. */
  maxAttempts: number;
  totalTimeoutSec: number;
  noChanges: { allow: TicketType[]; else: 'flag' | 'fail' | 'human' };
  /**
   * Changed files outside the ones the agent declared at its claim (`touches`): `flag` shows them to the reviewer,
   * `fail` sends the work back for rework, `human` has a person decide (evidence/scopeFlag.ts).
   */
  scope: 'flag' | 'fail' | 'human';
  stale: 'reverify' | 'flag';
  /** Reviewers run their own tool's code review before their verdict (model/codeReview.ts); off when absent. */
  codeReview?: boolean;
  /** How each verification gate acts (model/gateMode.ts); a gate the file leaves out takes its default. */
  gates: GateModes;
  /** Diff rules: a check to run or a question to answer when a change touches certain files (model/diffRule.ts). */
  rules: DiffRule[];
  github: { enabled: 'auto' | 'off'; requiredChecks: string[]; pollSec: number };
}

export interface CheckResult {
  name: string;
  argv: string[];
  cwd: string;
  exitCode: number | null;
  signal?: string;
  timedOut: boolean;
  durationMs: number;
  /** The command could not start (missing binary, bad cwd). */
  error?: string;
  /** Log file, relative to the tracker root. */
  log: string;
  /** Last lines of output, secrets redacted: what the agent and the ticket see. */
  tail: string;
  truncated: boolean;
}

export type AttemptResult = 'pass' | 'fail' | 'error' | 'interrupted';

/** A check that failed in an attempt exactly as it already did on main, a failure the trail lead accepted. */
export interface AttemptKnownFailure {
  name: string;
  /** The run on main it failed in, and that run's commit. */
  runId: string;
  commit: string | null;
}

/** One completion claim and what Teamtrail found. Written once, never rewritten. */
export interface VerificationAttempt {
  v: 1;
  id: string;
  mapId: string;
  ticketId: string;
  ticketKey: string;
  agent: string;
  sessionId?: string;
  /**
   * Who was behind the agent, beyond its trail name: `token:<id>` for a remote agent (one token may hold several
   * sessions under different names), `local:<id>` for a connection on this machine. A review must come from another.
   */
  origin?: string;
  /** The model the agent ran on when it submitted, read from its own logs; unset when it reports none. */
  model?: string;
  level: VerificationLevel;
  configHash: string;
  submittedAt: number;
  finishedAt: number;
  resolution: string;
  summary?: string;
  rationale?: string;
  alternatives?: string[];
  /** The agent's reason no files needed to change. */
  noCodeReason?: string;
  /** The pull request the agent named for this work. */
  pr?: number;
  /** Submitted over HTTP from another machine: no check ran here and no git evidence was read. */
  remote?: boolean;
  /** For a remote completion: the embedding server's check runner that ran its checks where its work is. */
  runner?: string;
  /**
   * The repo-relative files the agent said it changed. For a remote completion they are all there is, and nothing
   * here verified them; for a local one the git evidence says what actually changed.
   */
  declaredPaths?: string[];
  /** The path globs the agent declared at its claim (`touches`): its scope, compared with what changed. */
  touches?: string[];
  /** The guides the ticket took on at completion. Missing on attempts from before guides came by type. */
  guides?: AttemptGuide[];
  /**
   * A done ticket's completion checked again (verification/verifyAgain.ts): the decision of its earlier close, which
   * the close this attempt leads to replaces.
   */
  supersedes?: string;
  checks: CheckResult[];
  /** Checks the trail lead accepted the ticket without: not run for this attempt (verification/waivedChecks.ts). */
  waived?: WaivedCheck[];
  /** Checks whose `paths` none of the changed files is in: not run for this attempt (verification/pathScope.ts). */
  outOfScope?: OutOfScopeCheck[];
  result: AttemptResult;
  /**
   * Failed checks that fail the same way on main, known failures the trail lead accepted for the trail: the attempt
   * passes without them, and its proof is not verified (mainChecks/withKnownFailures.ts).
   */
  knownFailures?: AttemptKnownFailure[];
  /** Why the result is `error` or `interrupted`. */
  note?: string;
  /** The worktree the checks ran on, the changes since the claim and their flags. */
  git?: GitEvidence;
  /** The ticket's acceptance criteria matched to the evidence the agent gave. */
  criteria?: CriteriaResult;
  /** Checks that passed only on retry, on code they had failed on (the `flaky` gate, flaky/flakyGate.ts). */
  flaky?: AttemptFlaky;
  /**
   * What the check guard found: the work changed what its checks run, or weakened their tests (checkGuard/). With
   * `enforce`, a pass waits for the trail lead; missing when it found nothing (or is off).
   */
  guard?: AttemptGuard;
  /** The diff rules the changed files matched, with the agent's answers. Missing when none matched. */
  rules?: AttemptRule[];
  /** Screenshots the agent named as criteria evidence, copied at completion (criteria/screenshots.ts). */
  screenshots?: AttemptScreenshot[];
  /** The user flows Teamtrail walked in the running app (flows/), or why it couldn't. */
  flows?: AttemptFlows;
  /** The `user-flows` gate: e2e criteria Teamtrail didn't walk and pass, and why (flows/flowsGate.ts). */
  userFlows?: { mode: 'observe' | 'enforce'; criteria: string[]; why?: string };
}

export type VerdictKind = 'PASS' | 'FAIL' | 'NEEDS_HUMAN';

/** A review or a human decision on an attempt. */
export interface VerificationVerdict {
  v: 1;
  id: string;
  mapId: string;
  ticketId: string;
  attemptId: string;
  by: string;
  byKind: 'agent' | 'trail lead';
  sessionId?: string;
  /** The reviewer's origin (see `VerificationAttempt.origin`), for an agent's verdict. */
  origin?: string;
  /** The model the reviewer ran on, from its own logs; unset when it reports none. */
  model?: string;
  /** The model the work's author ran on (the attempt's, else its session's), as the review compared it. */
  authorModel?: string;
  /**
   * The reviewer ran the author's model (planning/matching/sameModel.ts) while the `independent-review` gate was on:
   * `observed` counted, `held` did not count until an agent on another model reviews or the trail lead approves.
   */
  sameModel?: 'observed' | 'held';
  verdict: VerdictKind;
  summary: string;
  findings: { path?: string; line?: number; severity: 'info' | 'warn' | 'error'; text: string }[];
  at: number;
  /** The code review pass the reviewer says it ran, or why not (model/codeReview.ts); only when asked or given. */
  codeReview?: CodeReviewPass;
  /** The guides the reviewer acted in, each with its checklist answers, when the review ticket had any. */
  guides?: GuideAnswers[];
  /** Verdicts from before guides came by type: the one guide the reviewer acted in. */
  guide?: { id: string; version: string };
  /** Verdicts from before guides came by type: the reviewer's answers to that guide's checklist. */
  checklist?: ChecklistAnswer[];
}
