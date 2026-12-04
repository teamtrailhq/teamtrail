import { BRAND } from '@teamtrail/core';
import { Button, Loading, MetaLine } from '../../components/ui';
import { FindingList } from './FindingList';
import { firstRunPlace } from './firstRunPlace';
import { summaryParts } from './readinessText';
import { useReadiness } from './useReadiness';

/**
 * Setup's checks step: whether Teamtrail can check agents' work in this repo, what blocks it with its one-click fix
 * (the suggested checks, approved as shown), and for what has no fix here the Settings section that sets it, so
 * nobody has to find Repo readiness. Setup waits behind Settings and comes back when it closes.
 */
export function ChecksStep(props: { openSettings: (section: string) => void }) {
  const r = useReadiness();
  const view = r.view;
  if (!view) return <Loading label="Reading the repo…" />;
  if (!view.readiness.read) return <p className="t-body">Checks can be set in Settings → Verification.</p>;
  const blocking = view.readiness.findings.filter((f) => f.level === 'blocks');
  const places = [...new Map(blocking.flatMap((f) => firstRunPlace(f) ?? []).map((p) => [p.section, p])).values()];
  return (
    <>
      <MetaLine parts={summaryParts(view.readiness)} />
      {blocking.length === 0 ? (
        <div className="setup-places">
          <p className="setup-live ok" role="status">
            Ready: your checks can run here.
          </p>
          <Button onClick={() => props.openSettings('verification')}>Edit checks</Button>
        </div>
      ) : (
        <p className="t-body">
          {BRAND.name} runs these checks itself whenever an agent finishes a ticket, so done means verified.
        </p>
      )}
      <FindingList findings={blocking} busy={r.busy} onFix={(f, ack) => void r.fix(f, ack)} />
      {r.error && <p className="vf-err">{r.error}</p>}
      {places.length > 0 && (
        <div className="setup-places">
          {places.map((p) => (
            <Button key={p.section} variant="primary" onClick={() => props.openSettings(p.section)}>
              {p.label}
            </Button>
          ))}
          <span className="t-meta">Setup continues when you close Settings.</span>
        </div>
      )}
    </>
  );
}
