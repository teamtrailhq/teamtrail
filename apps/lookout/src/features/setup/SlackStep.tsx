import { BRAND } from '@teamtrail/core';
import { Button } from '../../components/ui';
import { useSlackStatus } from '../slack';

/** Optional: Scout in Slack. Add Scout goes through Settings → Slack, where Slack's consent screen comes back to. */
export function SlackStep(props: { openSlack: () => void }) {
  const [s] = useSlackStatus(3000);
  if (!s) return <p className="t-body">Slack can be connected later in Settings → Slack.</p>;
  if (s.connected)
    return (
      <div className="setup-places">
        <p className="setup-live ok" role="status">
          Connected to {s.workspace?.name ?? 'Slack'}. Questions and approvals reach you there too.
        </p>
        <Button onClick={props.openSlack}>Slack settings</Button>
      </div>
    );
  return (
    <>
      <p className="t-body">
        Optional. {BRAND.assistant.name} posts agents' questions and approvals in Slack, so you can answer away from
        this page. Trails, decisions and approvals stay on this machine.
      </p>
      <div>
        <Button variant="primary" onClick={props.openSlack}>
          Add {BRAND.assistant.name} to Slack
        </Button>
      </div>
    </>
  );
}
