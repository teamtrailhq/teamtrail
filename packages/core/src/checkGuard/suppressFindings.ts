import type { GuardFinding } from '../model/checkGuard';
import { SUPPRESS_PATTERNS } from './suppressPatterns';
import type { GuardReaders } from './types';

const count = (text: string | null | undefined, r: RegExp) => (text ? (text.match(r) ?? []).length : 0);

const tally = (text: string | null, r: RegExp) => {
  const by = new Map<string, number>();
  for (const m of text?.match(r) ?? []) {
    const name = m
      .replace(/^(?:\/\/|\/\*|#!?\[?|#)\s*/, '')
      .replace(/\s*[(:]$/, '')
      .trim();
    by.set(name, (by.get(name) ?? 0) + 1);
  }
  return by;
};

/** The directives there are more of than before, by name, so the finding says which: `eslint-disable`, `@ts-ignore`. */
function names(before: string | null, after: string, r: RegExp): string[] {
  const was = tally(before, r);
  const grew = [...tally(after, r)].filter(([name, n]) => n > (was.get(name) ?? 0)).map(([name]) => name);
  return grew.slice(0, 3);
}

/**
 * Lint, type and coverage suppressions the work added in the files it changed (`eslint-disable`, `@ts-ignore`,
 * `# noqa`, `//nolint`, `#[allow(…)]`, `@SuppressWarnings`…), counted net per file. New files count too: a check
 * told to look away at new code passes for the wrong reason as much as at old code. A suppression that was there
 * before and moved is no finding; one that can't be read on the after side says nothing.
 */
export async function suppressFindings(o: { changed: string[]; read: GuardReaders }): Promise<GuardFinding[]> {
  const out: GuardFinding[] = [];
  for (const file of o.changed) {
    const p = SUPPRESS_PATTERNS.find((x) => x.file.test(file));
    if (!p) continue;
    const after = await o.read.after(file);
    if (typeof after !== 'string') continue;
    const before = await o.read.before(file);
    if (before === undefined) continue;
    const added = count(after, p.directive) - count(before, p.directive);
    if (added <= 0) continue;
    const which = names(before, after, p.directive).join(', ');
    const what = added === 1 ? '1 suppression' : `${added} suppressions`;
    out.push({ kind: 'suppressed', file, text: `${what} added in ${file} (${which})` });
  }
  return out;
}
