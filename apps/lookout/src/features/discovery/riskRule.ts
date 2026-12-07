/** A path the risk names in backticks, like `apps/api/src/jobs/pg-boss.types.ts` or `packages/api/`. */
const PATH = /`([\w@.-]+(?:\/[\w@.*-]+)+\/?)`/g;

/**
 * The diff rule Make it a rule… suggests for a brief's risk: the paths it names in backticks as `when` (none means
 * the trail lead picks them), and the risk itself as `why`, word for word, so the rule covers it once approved
 * (core briefRisks.ts matches a rule by its `why`).
 */
export function riskRule(text: string) {
  const when = [...new Set([...text.matchAll(PATH)].map((m) => m[1]))];
  return { when, why: text };
}
