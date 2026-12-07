import type { BriefChangesNotice } from './trail/briefNotices';

/** Tells the agent, once, that the trail lead asked for changes to its trail's brief (trail/briefNotices.ts). */
export function withBriefChanges(v: unknown, take: () => BriefChangesNotice | undefined) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const notice = take();
  return notice ? { ...v, briefChangesRequested: notice } : v;
}
