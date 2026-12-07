import type { CheckSuggestion, VerificationConfig } from '@teamtrail/core';

/** A check setup offers: as it would be saved, whether it is ticked, recommended (tests, lint, types) or the repo's own. */
export interface CheckChoice {
  key: string;
  name: string;
  run: string[];
  /** Repo-relative folder, '' for the top. */
  cwd: string;
  paths?: string[];
  /** A known check shape; an own script needs the person's say-so, given by ticking it. */
  known: boolean;
  recommended: boolean;
  on: boolean;
}

const RECOMMENDED = new Set(['test', 'lint', 'typecheck']);
const keyOf = (run: string[], cwd = '') => `${cwd.replace(/^\.\/?/, '')}\0${run.join(' ')}`;

/**
 * Setup's checks: the ones already saved first (ticked), then what reading the repo suggests, each once. With none
 * saved yet, tests, lint and type checks of a known shape come ticked (in a monorepo the packages' own, not the top's
 * that runs them all again); everything else waits to be ticked.
 */
export function checkChoices(config: VerificationConfig | undefined, suggestions: CheckSuggestion[]): CheckChoice[] {
  const saved = (config?.run ?? []).flatMap((name) => {
    const c = config?.checks[name];
    if (!c) return [];
    const cwd = c.cwd === '.' ? '' : (c.cwd ?? '');
    return [
      { key: keyOf(c.run, cwd), name, run: c.run, cwd, paths: c.paths, known: true, recommended: true, on: true },
    ];
  });
  const had = new Set(saved.map((c) => c.key));
  const fresh = !saved.length;
  const usual = (s: CheckSuggestion) => s.known && RECOMMENDED.has(s.role);
  // a monorepo's top-level `lint` usually runs every package's (turbo, pnpm -r): with the packages' own on offer,
  // ticking it too would run the same work twice on every finished ticket, so it waits under Also in your repo
  const inPackages = new Set(suggestions.filter((s) => s.cwd && usual(s)).map((s) => s.role));
  const offered = suggestions
    .filter((s) => !had.has(keyOf(s.run, s.cwd)))
    .map((s) => {
      const recommended = usual(s) && !(!s.cwd && inPackages.has(s.role));
      return {
        key: keyOf(s.run, s.cwd),
        name: s.name,
        run: s.run,
        cwd: s.cwd,
        paths: s.paths,
        known: s.known,
        recommended,
        on: fresh && recommended,
      };
    });
  return [...saved, ...offered];
}

/** A command typed in "Add your own", as a choice: ticked, named after its program and folder. */
export function ownChoice(command: string, folder: string, taken: string[]): CheckChoice {
  const run = command.trim().split(/\s+/);
  const cwd = folder
    .trim()
    .replace(/^\.\/?/, '')
    .replace(/\/+$/, '');
  const base =
    (run[run.length - 1] || run[0])
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'check';
  let name = base;
  for (let n = 2; taken.includes(name); n++) name = `${base}-${n}`;
  return { key: keyOf(run, cwd), name, run, cwd, known: false, recommended: false, on: true };
}
