import { useState } from 'react';
import { Button, Field } from '../../components/ui';
import { commandWords } from '../../lib/commandWords';
import { saveApp } from './saveApp';
import { useMarkSaved } from './useMarkSaved';
import type { VerificationConfigView } from './useVerificationConfig';

const READY = 'http://127.0.0.1:{port}/';

/**
 * Run the app: how Teamtrail starts it to walk user flows, once a ticket's checks pass. Saved and approved in one step
 * on the machine Teamtrail runs on (an unknown program asks once more), shown read-only elsewhere.
 */
export function AppSetting({ view, local }: { view: VerificationConfigView; local?: boolean }) {
  const app = view.config?.app;
  const [start, setStart] = useState(app?.start.join(' ') ?? '');
  const [cwd, setCwd] = useState(app?.cwd ?? '');
  const [ready, setReady] = useState(app?.readyUrl ?? READY);
  const [error, setError] = useState<string>();
  const [unknown, setUnknown] = useState(false);
  const markSaved = useMarkSaved();
  const blocked = view.approval?.waiting ? 'Approve the checks first.' : undefined;
  const base = view.approval?.base ?? 'none';
  const done = (err?: string) => {
    setError(err);
    setUnknown(!!err?.includes('unknown program') || !!err?.includes("isn't one"));
    if (!err) markSaved(true);
  };
  const save = async (acknowledged = false) => {
    const words = commandWords(start);
    if (!words.length) return setError('Say how the app starts, like npm run dev -- --port {port}.');
    const body = { start: words, readyUrl: ready.trim(), ...(cwd.trim() ? { cwd: cwd.trim() } : {}) };
    done(await saveApp({ app: body, base, acknowledged }));
  };
  const off = !local || !!blocked;
  return (
    <>
      <span className="set-field-label">Run the app for user flows</span>
      <Field label="Start command">
        <input
          value={start}
          onChange={(e) => setStart(e.target.value)}
          disabled={off}
          placeholder="npm run dev -- --port {port}"
        />
      </Field>
      <Field label="Folder">
        <input value={cwd} onChange={(e) => setCwd(e.target.value)} disabled={off} placeholder="the repository's top" />
      </Field>
      <Field label="Ready at">
        <input value={ready} onChange={(e) => setReady(e.target.value)} disabled={off} />
      </Field>
      {local && (
        <div className="form-actions">
          {app && (
            <Button variant="ghost" disabled={off} onClick={() => void saveApp({ app: null, base }).then(done)}>
              Remove
            </Button>
          )}
          {unknown && (
            <Button disabled={off} onClick={() => void save(true)}>
              I know what it runs: save anyway
            </Button>
          )}
          <Button variant="primary" disabled={off} onClick={() => void save()}>
            Save and approve
          </Button>
        </div>
      )}
      <span className="set-hint t-meta">
        After a ticket&apos;s checks pass, Teamtrail starts the app on a free port ({'{port}'}, also PORT), walks each
        confirmed user flow with your project&apos;s Playwright and stops it. Starting it runs the work&apos;s own code,
        as checks do.{blocked ? ` ${blocked}` : ''}
        {local === false ? ' Set on the machine Teamtrail runs on.' : ''}
      </span>
      {error && <span className="vf-err">{error}</span>}
    </>
  );
}
