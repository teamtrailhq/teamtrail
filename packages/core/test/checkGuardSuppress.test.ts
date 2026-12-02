import { describe, expect, it } from 'vitest';
import { checkGuardFindings } from '../src/checkGuard/checkGuardFindings';
import type { GuardReaders } from '../src/checkGuard/types';

type Files = Record<string, string>;

const readers = (before: Files, after: Files): GuardReaders => ({
  before: async (rel) => before[rel] ?? null,
  after: async (rel) => after[rel] ?? null,
});

async function find(before: Files, after: Files) {
  const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((f) => before[f] !== after[f]);
  const found = await checkGuardFindings({
    checks: [{ name: 'lint', spec: { run: ['npm', 'run', 'lint'], timeoutSec: 60 } }],
    changed,
    read: readers(before, after),
  });
  return found.filter((f) => f.kind === 'suppressed').map((f) => f.text);
}

describe('check guard: suppressions', () => {
  it('finds lint and type suppressions added to a file, naming them', async () => {
    const before = { 'src/a.ts': 'const a = 1;\n' };
    const after = {
      'src/a.ts': '// eslint-disable-next-line no-console\nconsole.log(a);\n// @ts-ignore\nconst a: number = "x";\n',
    };
    expect(await find(before, after)).toEqual([
      '2 suppressions added in src/a.ts (eslint-disable-next-line, @ts-ignore)',
    ]);
  });

  it('counts net: a suppression moved or already there is no finding', async () => {
    const before = { 'src/a.ts': '// @ts-expect-error old\nx();\n' };
    const after = { 'src/a.ts': 'y();\n// @ts-expect-error old\nx();\n' };
    expect(await find(before, after)).toEqual([]);
  });

  it('counts new files too', async () => {
    expect(await find({}, { 'pkg/b.go': 'package b\n\nfunc F() {} //nolint:unused\n' })).toEqual([
      '1 suppression added in pkg/b.go (nolint)',
    ]);
  });

  it('reads each language by its own syntax', async () => {
    const after: Files = {
      'a.py': 'import os  # noqa: F401\nx = f()  # type: ignore[arg-type]\n',
      'src/lib.rs': '#[allow(dead_code)]\nfn f() {}\n#![allow(clippy::all)]\n',
      'A.java': '@SuppressWarnings("unchecked")\nclass A {}\n',
      'a.rb': 'x = 1 # rubocop:disable Style/Foo\n',
      'a.dart': '// ignore: unused_element\nvoid f() {}\n',
      'A.cs': '#pragma warning disable CS0168\n',
      'a.php': '/** @phpstan-ignore-next-line */\n$x = 1;\n',
    };
    const found = await find({}, after);
    expect(found).toEqual([
      '1 suppression added in A.cs (pragma warning disable)',
      '1 suppression added in A.java (@SuppressWarnings)',
      '1 suppression added in a.dart (ignore)',
      '1 suppression added in a.php (@phpstan-ignore-next-line)',
      '2 suppressions added in a.py (noqa, type: ignore)',
      '1 suppression added in a.rb (rubocop:disable)',
      '2 suppressions added in src/lib.rs (allow)',
    ]);
  });

  it('leaves prose about suppressions alone', async () => {
    const after = { 'src/a.ts': 'const why = "we never use eslint-disable here";\n', 'a.py': 'x = "noqa"\n' };
    expect(await find({}, after)).toEqual([]);
  });

  it('says nothing about a file it cannot read after the change', async () => {
    const read: GuardReaders = { before: async () => 'x\n', after: async () => undefined };
    const found = await checkGuardFindings({ checks: [], changed: ['src/a.ts'], read });
    expect(found).toEqual([]);
  });
});
