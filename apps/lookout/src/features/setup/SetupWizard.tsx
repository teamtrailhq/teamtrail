import { BRAND } from '@teamtrail/core';
import type { ReactNode } from 'react';
import { Button, Panel, ScoutBadge, Wordmark } from '../../components/ui';
import { ChecksStep } from '../readiness';
import { AgentStep } from './AgentStep';
import { BranchesStep } from './BranchesStep';
import { SetupStepper } from './SetupStepper';
import { type SetupStep, stepAfter, stepBefore } from './setupSteps';
import { SlackStep } from './SlackStep';
import { useSetupDone } from './useSetupDone';

export interface SetupWizardProps {
  step: SetupStep;
  /** Moves to a step, or finishes setup with undefined. */
  go: (step: SetupStep | undefined) => void;
  agent: string;
  onAgent: (id: string) => void;
  /** An agent is connected to this Lookout now. */
  connected: boolean;
  /** Opens Settings at a section; setup waits behind it. */
  openSettings: (section: string) => void;
}

const QUESTIONS: Record<SetupStep, string> = {
  checks: `What should ${BRAND.name} check before work counts as done?`,
  branches: 'Where should agents work?',
  agent: 'Connect your coding agent',
  slack: 'Get questions in Slack too?',
};

/**
 * The setup wizard after the tracker: checks, branches, the agent and Slack, one at a time. Nothing here is
 * required: Next moves on whatever was chosen, any step's name opens it again to change it, Finish later closes it,
 * and Settings → Project → Setup opens it again.
 */
export function SetupWizard(props: SetupWizardProps) {
  const { step, go } = props;
  const next = stepAfter(step);
  const back = stepBefore(step);
  const done = useSetupDone(props.connected);
  const body: Record<SetupStep, ReactNode> = {
    checks: <ChecksStep openSettings={props.openSettings} />,
    branches: <BranchesStep />,
    agent: <AgentStep agent={props.agent} onAgent={props.onAgent} connected={props.connected} />,
    slack: <SlackStep openSlack={() => props.openSettings('slack')} />,
  };
  return (
    <div className="scrim">
      <Panel as="div" className="dialog onboarding setup-wizard">
        <div className="onb-brand">
          <Wordmark className="onb-title" />
        </div>
        <SetupStepper
          step={step}
          done={done}
          onStep={(s) => (s === 'tracker' ? props.openSettings('tracker') : go(s))}
        />
        <h2 className="onb-question t-heading">
          <ScoutBadge className="voice-badge" size={22} />
          {QUESTIONS[step]}
        </h2>
        <div className="setup-body">{body[step]}</div>
        {!next && <p className="t-meta">Change any step later: click its name above, or Settings → Project → Setup.</p>}
        <footer>
          <Button variant="ghost" className="setup-later" onClick={() => go(undefined)}>
            Finish later
          </Button>
          {back && <Button onClick={() => go(back)}>Back</Button>}
          <Button variant="primary" onClick={() => go(next)}>
            {next ? 'Next' : 'Done'}
          </Button>
        </footer>
      </Panel>
    </div>
  );
}
