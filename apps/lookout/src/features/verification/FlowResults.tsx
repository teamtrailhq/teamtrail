import type { VerificationAttempt } from '@teamtrail/core';
import { dur } from '../../lib';
import { ShotView } from './ShotView';

/**
 * The user flows Teamtrail walked in the running app for this attempt: each criterion passed, or failed at a step
 * with what Playwright said, with the screenshot Teamtrail took at the end. When none could be walked, why.
 */
export function FlowResults({ attempt }: { attempt: VerificationAttempt }) {
  const f = attempt.flows;
  if (!f) return null;
  if (!f.results.length)
    return <p className="vf-note">User flows weren&apos;t walked: {f.notRun ?? 'nothing to walk'}</p>;
  return (
    <ul className="vf-shots vf-flows" aria-label="User flows walked by Teamtrail">
      {f.results.map((r) => (
        <li key={r.criterion} className={`vf-shot ${r.status === 'passed' ? 'ok' : 'bad'}`}>
          <span>
            <span className="vf-mark">{r.status === 'passed' ? '✓' : '✕'}</span> {r.criterion} ·{' '}
            {r.status === 'passed' ? 'walked by Teamtrail' : `failed${r.step ? ` at step ${r.step}` : ''}`} ·{' '}
            {dur(r.durationMs)}
          </span>
          {r.error && <span className="t-code">{r.error}</span>}
          {r.shot && 'file' in r.shot && (
            <ShotView file={r.shot.file} alt={`Screenshot Teamtrail took walking ${r.criterion}`} />
          )}
        </li>
      ))}
    </ul>
  );
}
