import type { CheckSuggestion } from '@teamtrail/core';
import { describe, expect, it } from 'vitest';
import { checkChoices } from '../src/features/setup/checkChoices';

const s = (role: CheckSuggestion['role'], cwd: string, run: string[]): CheckSuggestion => ({
  name: `${cwd || 'top'}-${role}`,
  run,
  cwd,
  role,
  ecosystem: 'node',
  from: 'package.json',
  known: true,
  ...(cwd ? { paths: [`${cwd}/**`] } : {}),
});

describe("setup's check choices", () => {
  it("ticks a monorepo's package checks, not the top's that runs them all again", () => {
    const choices = checkChoices(undefined, [
      s('test', '', ['pnpm', 'test']),
      s('lint', '', ['pnpm', 'run', 'lint']),
      s('format', '', ['pnpm', 'run', 'format:check']),
      s('lint', 'apps/api', ['pnpm', 'run', 'lint']),
      s('typecheck', 'apps/api', ['pnpm', 'run', 'typecheck']),
    ]);
    const on = choices.filter((c) => c.on).map((c) => `${c.cwd || '.'} ${c.run.join(' ')}`);
    expect(on).toEqual(['. pnpm test', 'apps/api pnpm run lint', 'apps/api pnpm run typecheck']);
    expect(choices.find((c) => !c.cwd && c.run.includes('lint'))).toMatchObject({ recommended: false, on: false });
  });

  it('a single package still gets its tests, lint and types ticked', () => {
    const choices = checkChoices(undefined, [s('test', '', ['npm', 'test']), s('lint', '', ['npm', 'run', 'lint'])]);
    expect(choices.every((c) => c.on && c.recommended)).toBe(true);
  });
});
