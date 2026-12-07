import { Button } from '../../components/ui';
import { AgentCommand } from '../trail/AgentCommand';
import { resumeCommand } from '../trail/resumeCommand';
import { StartAgentsPick } from '../trail/StartAgentsPick';
import { StartModelPick } from '../trail/StartModelPick';
import { TrailFields } from '../trail/TrailFields';
import { useAgentRuns } from '../trail/useAgentRuns';
import { type MadeTrail, useCreateTrail } from '../trail/useCreateTrail';
import { type NewTrailInput, useTrailDraft } from '../trail/useTrailDraft';
import { SetupFooter } from './SetupFooter';
import type { SetupStep } from './setupSteps';
import { StartGate } from './StartGate';
import { TrailStarted } from './TrailStarted';
import type { SetupDone } from './useSetupDone';

/**
 * Setup step 3, the first trail: a name, the goal and everything it starts from (files, links). Create trail charts
 * it with its sources, once: the wizard keeps it (`made`), so stepping back and forth never makes a second. Then
 * Start the trail runs the agent on it in the background and lands on the map, only once checks and the agent are
 * green (StartGate names what's missing); Go to the trail and the command to copy stay open either way.
 */
export function TrailStep(props: {
  target: 'claude' | 'codex';
  name: string;
  connected: boolean;
  done: SetupDone;
  made?: MadeTrail;
  onMade: (m: MadeTrail) => void;
  onStep: (s: SetupStep) => void;
  onCreate: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
  onBack: () => void;
  onDone: (trail?: string) => void;
}) {
  const draft = useTrailDraft();
  const run = useCreateTrail(draft, props.onCreate, { made: props.made, onMade: props.onMade });
  const runs = useAgentRuns();
  const made = run.made;
  if (made) {
    const missing = (['checks', 'agent'] as const).filter((s) => !props.done[s]);
    const startable = props.target === 'claude' && runs.available;
    const start = () => void runs.start(made.id).then((ok) => ok && props.onDone(made.id));
    return (
      <>
        <TrailStarted
          made={made}
          name={props.name}
          connected={props.connected}
          startable={startable}
          onRetry={run.again}
        >
          <AgentCommand command={resumeCommand(props.target, made.id)} />
          {startable && <StartGate missing={missing} onStep={props.onStep} />}
          {runs.error && <p className="vf-err">{runs.error}</p>}
        </TrailStarted>
        <SetupFooter
          left={
            startable && (
              <>
                <StartModelPick models={runs.models} />
                <StartAgentsPick most={runs.most} worktrees={runs.worktrees} />
              </>
            )
          }
          right={
            <>
              <Button variant={startable ? 'ghost' : 'primary'} onClick={() => props.onDone(made.id)}>
                Go to the trail
              </Button>
              {startable && (
                <Button variant="primary" disabled={runs.busy || missing.length > 0} onClick={start}>
                  {runs.busy ? 'Starting…' : 'Start the trail'}
                </Button>
              )}
            </>
          }
        />
      </>
    );
  }
  return (
    <>
      <div className="setup-body">
        <TrailFields draft={draft} />
        {run.error && <p className="vf-err">{run.error}</p>}
      </div>
      <SetupFooter
        left={
          <Button variant="ghost" onClick={props.onBack}>
            Back
          </Button>
        }
        right={
          <>
            <Button variant="ghost" onClick={() => props.onDone()}>
              I’ll do it later
            </Button>
            <Button variant="primary" disabled={run.busy || !draft.ready} onClick={run.create}>
              {run.busy ? 'Creating…' : 'Create trail'}
            </Button>
          </>
        }
      />
    </>
  );
}
