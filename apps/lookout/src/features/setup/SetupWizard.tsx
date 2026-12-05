import { AGENT_INTEGRATIONS, BRAND } from '@teamtrail/core';
import { type ReactNode, useState } from 'react';
import { Button, Panel, Wordmark } from '../../components/ui';
import type { MadeTrail } from '../trail/useCreateTrail';
import type { NewTrailInput } from '../trail/useTrailDraft';
import { AgentStep } from './AgentStep';
import { ChecksPick } from './ChecksPick';
import { SetupStepper } from './SetupStepper';
import { SETUP_STEPS, type SetupStep, stepAfter, stepBefore } from './setupSteps';
import { TrailStep } from './TrailStep';
import { useAgentsSetUp } from './useAgentsSetUp';
import { useSetupDone } from './useSetupDone';

export interface SetupWizardProps {
  step: SetupStep;
  /** Moves to a step, or finishes setup with undefined. */
  go: (step: SetupStep | undefined) => void;
  agent: string;
  onAgent: (id: string) => void;
  /** An agent is connected to this Lookout now. */
  connected: boolean;
  /** The project has a trail on the map. */
  hasTrail: boolean;
  createTrail: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
  /** Shows a trail on the map, once setup closes on it. */
  showTrail: (id: string) => void;
}

const HEADS: Record<SetupStep, [string, string]> = {
  checks: [
    'What must pass before work counts as done?',
    'We read your repo. The usual checks are ticked. They run on this machine after each ticket, exactly as shown.',
  ],
  agent: [
    'Connect your coding agent',
    `${BRAND.name} sets it up for this repo, so it can pick up tickets and ask you questions.`,
  ],
  trail: [
    'What should your first trail deliver?',
    'Bring what you have: the brief, specs, call notes, links. Your agent reads it all and writes a plan for you to approve.',
  ],
};

/**
 * Setup after the tracker, three steps with one decision each: what must pass, the agent, the first trail. Nothing
 * is required: Finish later closes it at any step, every step has a way past (Skip, I'll do it later), any step's name opens it again, and Settings →
 * Project → Setup opens the wizard again. Each step brings its own footer, so its one primary action is its own.
 */
export function SetupWizard(props: SetupWizardProps) {
  const { step, go } = props;
  const agent = AGENT_INTEGRATIONS.find((a) => a.id === props.agent && a.status === 'primary');
  const name = agent?.name ?? 'Claude Code';
  const target = agent?.id === 'codex' ? 'codex' : 'claude';
  // set up by an earlier Connect, here or in a terminal, even while no session of it runs now
  const agents = useAgentsSetUp();
  const setUp = agents.setUp?.[target] === true;
  const done = useSetupDone({ connected: props.connected || setUp, hasTrail: props.hasTrail });
  // the trail setup made, kept while the person steps back and forth (no second Create)
  const [made, setMade] = useState<MadeTrail>();
  const next = () => go(stepAfter(step));
  const back = () => go(stepBefore(step) ?? step);
  const body: Record<SetupStep, ReactNode> = {
    checks: <ChecksPick onNext={next} onSkip={next} />,
    agent: (
      <AgentStep
        agent={props.agent}
        onAgent={props.onAgent}
        connected={props.connected}
        setUp={setUp}
        onConnected={agents.refresh}
        onBack={back}
        onNext={next}
      />
    ),
    trail: (
      <TrailStep
        target={target}
        name={name}
        connected={props.connected}
        done={done}
        made={made}
        onMade={setMade}
        onStep={go}
        onCreate={props.createTrail}
        onBack={back}
        onDone={(trail) => {
          go(undefined);
          if (trail) props.showTrail(trail);
        }}
      />
    ),
  };
  const [question, lead] = HEADS[step];
  return (
    <div className="scrim">
      <Panel as="div" className="dialog onboarding setup-wizard">
        <div className="setup-top">
          <Wordmark className="onb-title" />
          <span className="setup-top-right">
            <span className="t-meta">
              Step {SETUP_STEPS.indexOf(step) + 1} of {SETUP_STEPS.length}
            </span>
            <Button variant="ghost" size="sm" onClick={() => go(undefined)}>
              Finish later
            </Button>
          </span>
        </div>
        <SetupStepper step={step} done={done} onStep={go} />
        <div className="setup-head">
          <h2 className="t-heading">{question}</h2>
          <p className="t-body dim">{lead}</p>
        </div>
        {body[step]}
      </Panel>
    </div>
  );
}
