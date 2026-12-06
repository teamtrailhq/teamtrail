import type { MapSnapshot } from '@teamtrail/core';

/** A ticket an agent is on now. */
export interface UnderWay {
  mapId: string;
  ticketId: string;
  key: string;
  title: string;
}

/**
 * The tickets agents are on now: open, assigned and not held, on trails that aren't archived; only one trail's when
 * `mapId` is given. What a settings change made mid-trail can reach.
 */
export function workUnderWay(snaps: MapSnapshot[], mapId?: string): UnderWay[] {
  return snaps
    .filter((s) => !s.map.archived && (!mapId || s.map.id === mapId))
    .flatMap((s) =>
      s.tickets
        .filter((t) => t.state === 'open' && !!t.assignee && t.status !== 'blocked')
        .map((t) => ({ mapId: s.map.id, ticketId: t.id, key: t.key, title: t.title })),
    );
}
