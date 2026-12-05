import { useEffect, useRef, useState } from 'react';
import { trailSources } from '../../lib/trailSources';
import { draftKey, type SourceDraft } from './sourceDraft';

/** Sends one draft to the trail: the file or the link, then the source the trail now keeps. */
async function sendOne(mapId: string, d: SourceDraft) {
  if (d.file) return trailSources.addFile(mapId, d.file);
  return trailSources.addLink(mapId, d.url!);
}

/**
 * The sources list's drafts. Without a trail yet (New trail, setup) they wait, and `sendAll` sends them once it
 * exists, one at a time, keeping each refusal on its row. With one (`mapId`), the trail's sources are loaded and
 * whatever is added or removed is sent at once.
 */
export function useSourceDrafts(mapId?: string) {
  const [drafts, setDrafts] = useState<SourceDraft[]>([]);
  const live = useRef(mapId);
  live.current = mapId;
  const patch = (key: string, p: Partial<SourceDraft>) =>
    setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...p } : d)));
  const send = async (id: string, d: SourceDraft) => {
    patch(d.key, { busy: true, error: undefined });
    try {
      patch(d.key, { saved: await sendOne(id, d), busy: false, file: undefined });
      return true;
    } catch (e) {
      patch(d.key, { busy: false, error: (e as Error).message });
      return false;
    }
  };
  useEffect(() => {
    if (!mapId) return;
    void trailSources
      .list(mapId)
      .then((list) => setDrafts(list.map((saved) => ({ key: saved.id, saved }))))
      .catch(() => undefined);
  }, [mapId]);
  const add = (made: SourceDraft[]) => {
    setDrafts((all) => [...all, ...made]);
    if (live.current) for (const d of made) void send(live.current, d);
  };
  return {
    drafts,
    onFiles: (files: File[]) => add(files.map((file) => ({ key: draftKey(), file }))),
    onLink: (url: string) => add([{ key: draftKey(), url }]),
    onRemove: (key: string) => {
      const d = drafts.find((x) => x.key === key);
      setDrafts((all) => all.filter((x) => x.key !== key));
      if (live.current && d?.saved) void trailSources.remove(live.current, d.saved.id).catch(() => undefined);
    },
    /** Sends every draft not yet kept to the trail just made; how many it kept and how many it refused. */
    sendAll: async (id: string) => {
      let kept = 0;
      for (const d of drafts.filter((x) => !x.saved)) if (await send(id, d)) kept++;
      return { kept, refused: drafts.filter((x) => !x.saved).length - kept };
    },
  };
}
