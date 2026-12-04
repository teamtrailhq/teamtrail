import { type HitlTranscriptMode, PRIMARY_AGENT, PREFS_KEY } from '@teamtrail/core';
import type { ThemeChoice } from './theme';

/** GitHub and Linear are configured on the local server (repo/team and credentials); prefs only pick which one this browser shows. */
export type TrackerChoice = 'markdown' | 'github' | 'linear';

export interface Prefs {
  onboarded: boolean;
  /**
   * Where the setup wizard stands in each project, by project id: a step, or `done` once finished or put off there.
   * A project with no entry gets the wizard (features/setup/setupFor.ts).
   */
  setup?: Record<string, string>;
  /** 0.86.0's single wizard step for every project; read for a project with no `setup` entry, cleared on any move. */
  setupStep?: string;
  tracker: TrackerChoice;
  hitlTranscript: HitlTranscriptMode;
  agent: string;
  github: { repo: string };
  linear: { team: string };
  /** "While you were away": shown on return after `awayMinutes` hidden or idle. */
  briefing: { enabled: boolean; awayMinutes: number };
  theme: ThemeChoice;
}

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  tracker: 'markdown',
  hitlTranscript: 'summary',
  agent: PRIMARY_AGENT.id,
  github: { repo: '' },
  linear: { team: '' },
  briefing: { enabled: true, awayMinutes: 15 },
  theme: 'night',
};

export function loadPrefs(): Prefs {
  try {
    const saved = { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') } as Prefs;
    // The in-memory demo tracker is gone; anyone who had picked it lands on local markdown.
    if (!['markdown', 'github', 'linear'].includes(saved.tracker)) saved.tracker = 'markdown';
    return saved;
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Live getter used by the engine so Settings changes reach running sessions. */
export const currentPrefs = () => loadPrefs();
