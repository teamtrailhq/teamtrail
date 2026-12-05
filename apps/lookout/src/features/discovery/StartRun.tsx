import { Button } from '../../components/ui';
import { StartModelPick } from '../trail/StartModelPick';

/** The model to run and Start the trail, on the discovery banner while no agent is on the trail. */
export function StartRun({ run }: { run: { busy: boolean; blocked?: string; models: string[]; start: () => void } }) {
  return (
    <>
      {!run.blocked && <StartModelPick models={run.models} />}
      <Button size="sm" variant="primary" disabled={run.busy || !!run.blocked} onClick={run.start}>
        {run.busy ? 'Starting…' : 'Start the trail'}
      </Button>
    </>
  );
}
