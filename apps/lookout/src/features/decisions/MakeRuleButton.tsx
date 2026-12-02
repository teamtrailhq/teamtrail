import { decisionStatus, type AuditDecision } from '@teamtrail/core';
import { Button } from '../../components/ui';
import { openRulePrefilled, openSettingsAt } from '../settings';
import { decisionRule } from './decisionRule';
import type { DecisionMemory } from './useDecisionMemory';

/**
 * Make it a rule: a decision about a folder (its area, from the files its ticket's work changed) opens Settings →
 * Diff rules prefilled, so the next change there is checked or asked about before review instead of remembered.
 * Nothing is saved until the trail lead saves the rule. Only for a folder: a risk category has no files to match.
 */
export function MakeRuleButton({ d, memory }: { d: AuditDecision; memory?: DecisionMemory | null }) {
  const area = memory?.[`${d.mapId}/${d.id}`]?.area;
  if (decisionStatus(d) !== 'active' || !area?.endsWith('/')) return null;
  return (
    <Button
      onClick={() => openRulePrefilled(openSettingsAt, decisionRule(d, area))}
      data-tip={`Check or ask about changes in ${area} before review, instead of remembering this decision`}
    >
      Make it a rule…
    </Button>
  );
}
