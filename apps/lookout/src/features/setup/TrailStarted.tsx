import type { ReactNode } from 'react';
import type { MadeTrail } from '../trail/useCreateTrail';

/** After setup's Create trail: the trail made, the command (children) that starts it, and what happens next. */
export function TrailStarted(props: {
  made: MadeTrail;
  name: string;
  connected: boolean;
  /** Start the trail can run the agent on it in the background from here (useAgentRuns.ts). */
  startable: boolean;
  onRetry: () => void;
  children: ReactNode;
}) {
  const { made, name } = props;
  const files = made.kept ? ` with ${made.kept} source${made.kept === 1 ? '' : 's'}` : '';
  return (
    <div className="setup-body">
      <p className="t-body">
        Trail {made.key} is on the map{files}.{' '}
        {props.startable
          ? `Start the trail runs ${name} on it in the background and takes you to the map. Or paste this in a terminal in this repo’s folder.`
          : `Start it in ${name}: paste this in a terminal in this repo’s folder.`}
      </p>
      {props.children}
      {made.refused > 0 && (
        <p className="vf-err">
          {made.refused} source{made.refused === 1 ? ' was' : 's were'} not kept.{' '}
          <button type="button" className="d-more" onClick={props.onRetry}>
            Try again
          </button>
        </p>
      )}
      <ol className="setup-next">
        <li>{name} reads the goal and every source.</li>
        <li>It asks you what it can’t tell from them, here or in Slack.</li>
        <li>It writes the brief and the tickets. Nothing is built until you approve the plan.</li>
      </ol>
      <p className={props.connected ? 'setup-live ok' : 'setup-live'} role="status">
        {props.connected ? `✓ ${name} is working with this Lookout.` : `Waiting for ${name} to start the trail.`}
      </p>
    </div>
  );
}
