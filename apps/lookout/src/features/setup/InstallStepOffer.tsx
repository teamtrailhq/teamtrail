import { Button } from '../../components/ui';
import type { InstallOffer } from './installOffer';
import { SetupFooter } from './SetupFooter';

const where = (cwd?: string) => (cwd ? `in ${cwd}` : 'at the top of the repo');

/**
 * After the checks are saved: the frozen installs checks on main need, shown exactly as they'll be added. Checks on
 * main run in a fresh worktree, where only setup steps install anything. Skip moves on without them (Repo readiness
 * offers them again).
 */
export function InstallStepOffer(props: {
  offer: InstallOffer;
  busy: boolean;
  error?: string;
  onAdd: () => void;
  onSkip: () => void;
}) {
  return (
    <>
      <div className="setup-body">
        <p className="t-body">
          Before agents build, your checks run once on main, in a fresh copy of the repo where nothing is installed yet.
          Add {props.offer.findings.length === 1 ? 'this install step' : 'these install steps'} so they can:
        </p>
        <ul className="ck-list sunk">
          {props.offer.findings.map((f) =>
            f.fix?.kind === 'add-setup' ? (
              <li key={f.id} className="ck-row">
                <code>{f.fix.run.join(' ')}</code> <span className="t-meta">{where(f.fix.cwd)}</span>
              </li>
            ) : null,
          )}
        </ul>
        {props.error && <p className="vf-err">{props.error}</p>}
      </div>
      <SetupFooter
        left={
          <Button variant="ghost" onClick={props.onSkip}>
            Skip
          </Button>
        }
        right={
          <Button variant="primary" disabled={props.busy} onClick={props.onAdd}>
            Add and continue
          </Button>
        }
      />
    </>
  );
}
