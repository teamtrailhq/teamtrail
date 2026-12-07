import { Button } from '../../components/ui';
import { StartAgentsPick } from '../trail/StartAgentsPick';
import { StartModelPick } from '../trail/StartModelPick';

/** The model, how many agents at once, and Start the trail, on the discovery banner while no agent is on the trail. */
export function StartRun({
  run,
}: {
  run: { busy: boolean; blocked?: string; models: string[]; most: number; worktrees: boolean; start: () => void };
}) {
  return (
    <>
      {!run.blocked && <StartModelPick models={run.models} />}
      {!run.blocked && <StartAgentsPick most={run.most} worktrees={run.worktrees} />}
      <Button size="sm" variant="primary" disabled={run.busy || !!run.blocked} onClick={run.start}>
        {run.busy ? 'Starting…' : 'Start the trail'}
      </Button>
    </>
  );
}
