import type { SourceDraft } from './sourceDraft';

/**
 * Sends the drafts queued when Create was clicked, one at a time, each as it is now (`current`): one removed or
 * kept meanwhile is skipped. How many were kept and how many refused.
 */
export async function sendQueued(
  queued: SourceDraft[],
  current: () => SourceDraft[],
  send: (d: SourceDraft) => Promise<boolean>,
) {
  let kept = 0;
  let refused = 0;
  for (const { key } of queued) {
    const d = current().find((x) => x.key === key);
    if (!d || d.saved) continue;
    if (await send(d)) kept++;
    else refused++;
  }
  return { kept, refused };
}
