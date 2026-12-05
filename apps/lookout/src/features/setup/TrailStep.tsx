import { Button } from '../../components/ui';
import { AgentCommand } from '../trail/AgentCommand';
import { resumeCommand } from '../trail/resumeCommand';
import { StartResultLine } from '../trail/StartResultLine';
import { TrailFields } from '../trail/TrailFields';
import { useCreateTrail } from '../trail/useCreateTrail';
import { useStartInTerminal } from '../trail/useStartInTerminal';
import { type NewTrailInput, useTrailDraft } from '../trail/useTrailDraft';
import { SetupFooter } from './SetupFooter';
import { TrailStarted } from './TrailStarted';

/**
 * Setup step 3, the first trail: a name, the goal and everything it starts from (files, links). Create trail charts
 * it with its sources; then the one command that starts it in the agent, and what happens next. I'll do it later
 * finishes setup without a trail.
 */
export function TrailStep(props: {
  target: 'claude' | 'codex';
  name: string;
  connected: boolean;
  onCreate: (input: NewTrailInput) => Promise<{ key: string; id: string }>;
  onBack: () => void;
  onDone: (trail?: string) => void;
}) {
  const draft = useTrailDraft();
  const run = useCreateTrail(draft, props.onCreate);
  const terminal = useStartInTerminal(props.target);
  const made = run.made;
  if (made)
    return (
      <>
        <TrailStarted
          made={made}
          name={props.name}
          connected={props.connected}
          startable={terminal.available}
          onRetry={run.again}
        >
          <AgentCommand command={resumeCommand(props.target, made.id)} />
          <StartResultLine result={terminal.result} />
        </TrailStarted>
        <SetupFooter
          right={
            <>
              {terminal.available && !props.connected && (
                <Button disabled={terminal.busy} onClick={() => terminal.start(made.id)}>
                  {terminal.busy ? 'Opening Terminal…' : 'Start the trail'}
                </Button>
              )}
              <Button variant="primary" onClick={() => props.onDone(made.id)}>
                Go to the trail
              </Button>
            </>
          }
        />
      </>
    );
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
