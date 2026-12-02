import type { ReadinessCheck, ReadinessFinding } from '../model/readiness';
import type { RepoUnit, UnitCommand } from '../model/repoProfile';
import { approvedChecks } from './approvedChecks';
import { folderLabel } from './folderLabel';
import type { ApprovedCheck, ReadinessInput } from './types';
import { unitChecked } from './unitChecked';

const MAX_FINDINGS = 10;
const STATIC_ROLES = new Set(['lint', 'typecheck', 'check']);

/**
 * Words in a check's argv that say it runs static analysis: a lint or type check (`npm run lint`, `tsc`, `ruff`,
 * `cargo clippy`, `go vet`), or a project's own all-in-one `check` (`npm run check`, `./gradlew check`).
 */
const STATIC_WORD =
  /^(?:lint|lint:\S+|typecheck|type-check|types|check|tsc|vue-tsc|eslint|biome|oxlint|ruff|mypy|pyright|pylint|flake8|clippy|vet|golangci-lint|staticcheck|rubocop|phpstan|psalm|swiftlint|credo|dialyzer|analyze|detekt|ktlint|spotbugs)$/;

const inside = (cwd: string, dir: string) => cwd === dir || (!!dir && cwd.startsWith(`${dir}/`));
const same = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => w === b[i]);

/** Whether a check runs static analysis: one of the unit's own lint or type commands, or a word that says so. */
const runsStatic = (check: ApprovedCheck, commands: UnitCommand[]) =>
  commands.some((c) => same(c.run, check.run)) ||
  check.run.some((word) => STATIC_WORD.test(word.split('/').pop() ?? ''));

/** The approved checks that run in the unit: in its folder or below, or at the workspace root that builds it. */
const checksIn = (unit: RepoUnit, checks: ApprovedCheck[]) =>
  checks.filter((c) => inside(c.cwd, unit.dir) || (unit.memberOf !== undefined && c.cwd === unit.memberOf));

/** The unit's suggested lint and type checks not already in verification.json. */
function suggestedFor(input: ReadinessInput, unit: RepoUnit, taken: Set<string>): ReadinessCheck[] {
  return input.suggestions
    .filter((s) => s.cwd === unit.dir && !taken.has(s.name) && STATIC_ROLES.has(s.role))
    .map((s) => ({ name: s.name, run: s.run, cwd: s.cwd, known: s.known }));
}

/**
 * Units whose tests a check runs but whose lint or type check none does, while the unit has one (a `lint` or
 * `typecheck` script, `cargo clippy`, `go vet`…). Tests catch what the code does; lint and types catch what it
 * permits, cheaply and on every change, so an agent's shortcut is stopped before review. Advice (`info`): it holds
 * nothing, and the fix adds the unit's own commands as checks.
 */
export function staticFindings(input: ReadinessInput): ReadinessFinding[] {
  const checks = approvedChecks(input.config);
  if (!checks.length) return [];
  const taken = new Set(Object.keys(input.config?.checks ?? {}));
  const out: ReadinessFinding[] = [];
  for (const unit of input.profile.units) {
    if (out.length >= MAX_FINDINGS) break;
    const commands = unit.commands.filter((c) => c.role === 'lint' || c.role === 'typecheck');
    if (!commands.length || !unitChecked(unit, checks)) continue;
    const mine = unit.commands.filter((c) => STATIC_ROLES.has(c.role));
    if (checksIn(unit, checks).some((c) => runsStatic(c, mine))) continue;
    const add = suggestedFor(input, unit, taken);
    out.push({
      id: `static:${unit.dir}`,
      kind: 'static',
      level: 'info',
      unit: unit.dir,
      text: `No check runs ${folderLabel(unit.dir)}'s ${[...new Set(commands.map((c) => c.role))].join(' or ')}`,
      why: `${commands.map((c) => c.from).join(', ')} in ${folderLabel(unit.dir)}; the approved checks there run only tests`,
      ...(add.length ? { fix: { kind: 'add-checks', checks: add } } : {}),
    });
  }
  return out;
}
