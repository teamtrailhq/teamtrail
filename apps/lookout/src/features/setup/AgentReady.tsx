import { Button } from '../../components/ui';

/**
 * The agent step once the agent is set up: working with this Lookout now, or set up for the repo and not started yet
 * (it shows here once a session starts). Connect again redoes it, for another version or a changed setup.
 */
export function AgentReady(props: { name: string; connected: boolean; onAgain: () => void }) {
  return (
    <div className="setup-ready">
      <p className="setup-live ok" role="status">
        {props.connected
          ? `✓ ${props.name} is working with this Lookout.`
          : `✓ ${props.name} is set up for this repo. It shows as working here once you start it.`}
      </p>
      <Button variant="ghost" size="sm" onClick={props.onAgain}>
        Connect again
      </Button>
    </div>
  );
}
