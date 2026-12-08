import type { SourceDraft } from './sourceDraft';

/**
 * Sends the drafts queued when Create (or Try again) was clicked, one at a time, each as it is now (`current`): one
 * removed or kept meanwhile is skipped, and one already being sent (`busy`, added after Create, or still uploading
 * from an earlier click) is never sent twice: its upload under way (`sending`) is awaited and counted instead. How
 * many were kept and how many refused.
 */
export async function sendQueued(o: {
  queued: SourceDraft[];
  current: () => SourceDraft[];
  send: (d: SourceDraft) => Promise<boolean>;
  sending: (key: string) => Promise<boolean> | undefined;
}) {
  let kept = 0;
  let refused = 0;
  for (const { key } of o.queued) {
    const d = o.current().find((x) => x.key === key);
    if (!d || d.saved) continue;
    const ok = d.busy ? o.sending(key) : o.send(d);
    if (!ok) continue;
    if (await ok) kept++;
    else refused++;
  }
  return { kept, refused };
}
