import { useState } from 'react';
import { Choice } from '../../components/ui';
import { useLatest } from '../../hooks/useLatest';
import { apiBase } from '../../lib/apiBase';
import { LEVEL_TEXT } from '../../lib/verification';
import { useMarkSaved } from './useMarkSaved';
import type { VerificationConfigView } from './useVerificationConfig';

const OPTIONS = [
  { on: false, title: 'Off', sub: 'Reviewers read the change under their guides' },
  { on: true, title: 'Run it first', sub: 'Claude Code and Codex run their own code review too' },
];

/**
 * Whether a reviewer runs its own tool's code review before its verdict, on top of the ticket's guides. Set on the
 * machine Teamtrail runs on (approved as it's saved), shown elsewhere.
 */
export function CodeReviewSetting({ view, local }: { view: VerificationConfigView; local?: boolean }) {
  const [error, setError] = useState<string>();
  const markSaved = useMarkSaved();
  const current = view.config?.codeReview === true;
  const start = view.config?.default ?? 'checks';
  const noReview = !start.includes('review') && `New trails here start at ${LEVEL_TEXT[start]}, which has no review.`;
  const blocked = view.approval?.waiting ? 'Approve the checks first.' : undefined;
  const save = useLatest(async (on: boolean, undoable = true) => {
    if (on === current) return;
    const was = current;
    setError(undefined);
    const res = await fetch(`${apiBase()}/verification/code-review`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on, base: view.approval?.base ?? 'none' }),
    }).catch(() => undefined);
    // approved and journaled under _trust with the write
    if (res?.ok) return markSaved(true, undoable ? () => void save(was, false) : undefined);
    const body = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
    setError(body?.error ?? "The server didn't answer.");
  });
  return (
    <>
      <span className="set-field-label">Code review by the reviewing agent</span>
      <div className="choice-row vf-levels">
        {OPTIONS.map((o) => (
          <Choice
            key={o.title}
            on={current === o.on}
            title={o.title}
            sub={o.sub}
            disabled={!local || !!blocked}
            onClick={() => void save(o.on)}
          />
        ))}
      </div>
      <span className="set-hint t-meta">
        Runs on tickets at Checks + review or higher, and uses more of your agent&apos;s plan.
        {noReview ? ` ${noReview}` : ''}
        {blocked ? ` ${blocked}` : ''}
        {local === false ? ' Set on the machine Teamtrail runs on.' : ''}
      </span>
      {error && <span className="vf-err">{error}</span>}
    </>
  );
}
