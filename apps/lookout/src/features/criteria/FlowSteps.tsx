import type { FlowStep } from '@teamtrail/core';
import { flowStepText } from './flowStepText';

/**
 * A criterion's user flow: the steps Teamtrail walks in the running app to check it. Shown where criteria are
 * confirmed, since confirming them confirms the flow too; plain text, never markdown.
 */
export function FlowSteps({ steps }: { steps: FlowStep[] }) {
  return (
    <div className="flow-steps">
      <span className="mono-label">User flow</span>
      <ol>
        {steps.map((s, i) => (
          <li key={i}>{flowStepText(s)}</li>
        ))}
      </ol>
    </div>
  );
}
