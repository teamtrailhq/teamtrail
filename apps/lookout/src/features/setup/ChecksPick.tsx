import { useState } from 'react';
import { Button, Loading } from '../../components/ui';
import { FindingList, useReadiness } from '../readiness';
import { CheckChoiceRow } from './CheckChoiceRow';
import { addInstallSteps, type InstallOffer, loadInstallOffer } from './installOffer';
import { InstallStepOffer } from './InstallStepOffer';
import { OwnCheckAdd } from './OwnCheckAdd';
import { saveChecks } from './saveChecks';
import { SetupFooter } from './SetupFooter';
import { useCheckChoices } from './useCheckChoices';

const SHOWN = 3;

/**
 * Setup step 1, what must pass: the usual checks ticked (tests, lint, types; a long list scrolls in place), the rest the repo runs under Also in
 * your repo, three at a time, and Add your own. Use these N checks saves and approves exactly the ticked ones, then
 * offers the install steps checks on main need (InstallStepOffer.tsx); Skip leaves the checks as they are. What else stops checks running here (a program missing) shows under it.
 */
export function ChecksPick(props: { onNext: () => void; onSkip: () => void }) {
  const c = useCheckChoices();
  const readiness = useReadiness();
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [offer, setOffer] = useState<InstallOffer>();
  if (c.loading) return <Loading label="Reading the repo…" />;
  const recommended = c.choices.filter((x) => x.recommended);
  const others = c.choices.filter((x) => !x.recommended);
  const shown = more ? others : others.slice(0, SHOWN);
  const count = c.choices.filter((x) => x.on).length;
  const other = (readiness.view?.readiness.findings ?? []).filter((f) => f.level === 'blocks' && f.kind !== 'checks');
  // then the install steps checks on main need, shown before they are added (InstallStepOffer)
  const use = async () => {
    setBusy(true);
    const refused = c.changed ? await saveChecks({ choices: c.choices, base: c.base }) : undefined;
    if (refused) {
      setBusy(false);
      return setError(refused);
    }
    const next = count > 0 ? await loadInstallOffer() : undefined;
    setBusy(false);
    if (next) return setOffer(next);
    props.onNext();
  };
  const add = async (o: InstallOffer) => {
    setBusy(true);
    const refused = await addInstallSteps(o);
    setBusy(false);
    if (refused) return setError(refused);
    props.onNext();
  };
  if (offer)
    return (
      <InstallStepOffer offer={offer} busy={busy} error={error} onAdd={() => void add(offer)} onSkip={props.onNext} />
    );
  return (
    <>
      <div className="setup-body">
        {recommended.length > 0 && (
          <section className="ck-group">
            <div className="src-head">
              <span className="new-trail-label">Recommended</span>
              <span className="t-meta">Tests, lint and types · {recommended.length}</span>
            </div>
            <ul className="ck-list ck-capped sunk">
              {recommended.map((x) => (
                <CheckChoiceRow key={x.key} choice={x} onToggle={() => c.toggle(x.key)} />
              ))}
            </ul>
          </section>
        )}
        {others.length > 0 && (
          <section className="ck-group">
            <div className="src-head">
              <span className="new-trail-label">Also in your repo</span>
              {others.length > SHOWN && (
                <button type="button" className="d-more" onClick={() => setMore(!more)}>
                  {more ? 'Show fewer' : `Show ${others.length - SHOWN} more`}
                </button>
              )}
            </div>
            <ul className="ck-list ck-capped">
              {shown.map((x) => (
                <CheckChoiceRow key={x.key} choice={x} onToggle={() => c.toggle(x.key)} />
              ))}
            </ul>
          </section>
        )}
        {!c.choices.length && (
          <p className="t-body">No checks found yet. Add your own, or skip: your first trail can propose them.</p>
        )}
        <OwnCheckAdd onAdd={c.addOwn} />
        <FindingList findings={other} busy={readiness.busy} onFix={(f, ack) => void readiness.fix(f, ack)} />
        {error && <p className="vf-err">{error}</p>}
      </div>
      <SetupFooter
        left={
          <Button variant="ghost" onClick={props.onSkip}>
            Skip for now
          </Button>
        }
        right={
          <Button variant="primary" disabled={busy} onClick={() => void use()}>
            {count ? `Use these ${count} check${count === 1 ? '' : 's'}` : 'Continue without checks'}
          </Button>
        }
      />
    </>
  );
}
