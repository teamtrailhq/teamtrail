import { apiBase } from '../../lib/apiBase';
import type { CheckChoice } from './checkChoices';

/**
 * Saves the ticked checks as verification.json and approves them in one step (`PUT /verification/config`, over the
 * file as it was loaded). Ticking a check is the say-so for what it runs, an own script included.
 */
export async function saveChecks(o: { choices: CheckChoice[]; base: string }): Promise<string | undefined> {
  const checks = o.choices
    .filter((c) => c.on)
    .map((c) => ({ name: c.name, run: c.run, cwd: c.cwd, ...(c.paths?.length ? { paths: c.paths } : {}) }));
  const res = await fetch(`${apiBase()}/verification/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ checks, base: o.base, acknowledged: true }),
  }).catch(() => undefined);
  if (res?.ok) return undefined;
  const body = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
  return body?.error ?? "The server didn't answer.";
}
