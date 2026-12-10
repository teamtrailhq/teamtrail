import { CheckFindingList } from '../check-screening';
import { AppSetting } from './AppSetting';
import { ChecksEditor } from './ChecksEditor';
import { ChecksList } from './ChecksList';
import { CodeReviewSetting } from './CodeReviewSetting';
import { ScopeSetting } from './ScopeSetting';
import type { VerificationConfigView } from './useVerificationConfig';

/**
 * The checks every completion runs, what a change outside the declared files does, whether
 * reviewers run their own code review, and how the app starts for user
 * flows: edited on the machine
 * Teamtrail runs on, read elsewhere.
 */
export function VerificationChecks(props: { view: VerificationConfigView; local?: boolean; file: string }) {
  const { view, local, file } = props;
  const c = view.config;
  return (
    <>
      {local && <ChecksEditor key={view.approval?.base ?? 'none'} view={view} />}
      {!local && !view.exists && (
        <span className="set-hint t-meta">No checks yet. They're set on the machine Teamtrail runs on.</span>
      )}
      {!local && c && view.exists && <ChecksList config={c} file={file} hash={view.hash} />}
      {!local && <CheckFindingList findings={view.screening ?? []} named />}
      {c && view.exists && <ScopeSetting view={view} local={local} />}
      {c && view.exists && <CodeReviewSetting view={view} local={local} />}
      {c && view.exists && <AppSetting key={view.approval?.base ?? 'none'} view={view} local={local} />}
    </>
  );
}
