import { apiBase } from '../../lib/apiBase';

/** `PUT /verification/app`: writes and approves how the app starts (null removes it); the server's error when refused. */
export async function saveApp(o: { app: unknown; base: string; acknowledged?: boolean }): Promise<string | undefined> {
  const res = await fetch(`${apiBase()}/verification/app`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(o),
  }).catch(() => undefined);
  if (res?.ok) return undefined;
  const body = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
  return body?.error ?? "The server didn't answer.";
}
