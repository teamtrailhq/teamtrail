import type { MapSnapshot } from '@teamtrail/core';
import type { UnderWayKind } from './underWayLine';
import { workUnderWay } from './workUnderWay';

/** The work a change reaches: a trail's guides only that trail's, everything else every trail's. */
export const workContextTickets = (work: { snaps: MapSnapshot[]; mapId?: string }, kind: UnderWayKind) =>
  workUnderWay(work.snaps, kind === 'told' ? work.mapId : undefined);
