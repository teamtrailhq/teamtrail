import { readBrief } from '@teamtrail/core/agents';

/** The trail lead's change request on the brief of the trail an agent works on, as it is told. */
export interface BriefChangesNotice {
  trail: string;
  note?: string;
  next: string;
}

const NEXT =
  'The trail lead asked for changes to the discovery brief. Revise it as the note says and call submit_brief again (no claim needed) before you go on: implementation waits for the brief.';

/**
 * Tells one agent connection, once per request, that the trail lead asked for changes to the brief of the trail it
 * works on: an agent busy with other tickets would otherwise only learn it from its next claim.
 */
export class BriefNotices {
  private told = new Set<string>();

  constructor(private readonly o: { root: string; trail: () => string | undefined }) {}

  /** The change request not told yet, if the agent's trail has one. */
  take(): BriefChangesNotice | undefined {
    const trail = this.o.trail();
    if (!trail) return undefined;
    const brief = readBrief(this.o.root, trail);
    if (brief?.status !== 'changes-requested') return undefined;
    const key = `${trail}@${brief.decidedAt ?? ''}`;
    if (this.told.has(key)) return undefined;
    this.told.add(key);
    return { trail, ...(brief.note ? { note: brief.note } : {}), next: NEXT };
  }
}
