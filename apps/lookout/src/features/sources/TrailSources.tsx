import { SourcesField } from './SourcesField';
import { useSourceDrafts } from './useSourceDrafts';

/**
 * Plan → Sources: what a trail starts from, files and links, added and removed at once. An agent reads new ones the
 * next time it reads the trail's sources.
 */
export function TrailSources({ mapId }: { mapId: string }) {
  const sources = useSourceDrafts(mapId);
  return (
    <div className="plan-sources">
      <SourcesField {...sources} />
    </div>
  );
}
