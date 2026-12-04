import { BRAND } from '@teamtrail/core';
import { useState } from 'react';
import { Choice } from '../../components/ui';
import { useWorkspaces } from '../workspaces';

/** Where agents work: a worktree and branch of their own per ticket, or this checkout. Saved on a click. */
export function BranchesStep() {
  const { view, save } = useWorkspaces();
  const [error, setError] = useState<string>();
  if (view === undefined) return null;
  if (view === null) return <p className="t-body">Branches per ticket can be set in Settings → Workspaces.</p>;
  const on = view.settings.worktrees;
  const pick = (worktrees: boolean) => {
    if (worktrees === on) return;
    setError(undefined);
    save({ ...view.settings, worktrees }).then(setError, (e: Error) => setError(e.message));
  };
  return (
    <>
      <div className="choice-row">
        <Choice
          on={on}
          title="A branch per ticket"
          sub="Each ticket an agent claims gets its own worktree and branch, so agents working at once never collide."
          onClick={() => pick(true)}
        />
        <Choice
          on={!on}
          title="This checkout"
          sub="Agents work in this folder, on the branch you have checked out. Simplest with one agent."
          onClick={() => pick(false)}
        />
      </div>
      <p className="t-meta">
        Start from your main branch, pulled, with nothing uncommitted. You review and merge the branches; {BRAND.name}{' '}
        never merges, pushes or deletes them.
      </p>
      {error && <p className="vf-err">{error}</p>}
    </>
  );
}
