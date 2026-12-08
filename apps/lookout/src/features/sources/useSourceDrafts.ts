import { useEffect, useRef, useState } from 'react';
import { trailSources } from '../../lib/trailSources';
import { sendQueued } from './sendQueued';
import { draftKey, type SourceDraft } from './sourceDraft';

/** Sends one draft to the trail: the file or the link, then the source the trail now keeps. */
async function sendOne(mapId: string, d: SourceDraft) {
  if (d.file) return trailSources.addFile(mapId, d.file);
  return trailSources.addLink(mapId, d.url!);
}

/**
 * The sources list's drafts. Without a trail yet (New trail, setup) they wait, and `sendAll` sends them once it
 * exists, one at a time, keeping each refusal on its row; one removed meanwhile is never sent. With a trail
 * (`mapId`, or the one `sendAll` sent to), the trail's sources are loaded and whatever is added or removed is sent
 * at once.
 */
export function useSourceDrafts(mapId?: string) {
  const [drafts, setDrafts] = useState<SourceDraft[]>([]);
  const now = useRef(drafts);
  now.current = drafts;
  const made = useRef<string>();
  const live = useRef(mapId);
  live.current = mapId ?? made.current;
  const patch = (key: string, p: Partial<SourceDraft>) =>
    setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...p } : d)));
  // the uploads under way, by draft, so a second click awaits one instead of sending it again
  const sending = useRef(new Map<string, Promise<boolean>>());
  const upload = async (id: string, d: SourceDraft) => {
    patch(d.key, { busy: true, error: undefined });
    try {
      patch(d.key, { saved: await sendOne(id, d), busy: false, file: undefined });
      return true;
    } catch (e) {
      patch(d.key, { busy: false, error: (e as Error).message });
      return false;
    }
  };
  const send = (id: string, d: SourceDraft) => {
    const under = sending.current.get(d.key);
    if (under) return under;
    const p = upload(id, d).finally(() => sending.current.delete(d.key));
    sending.current.set(d.key, p);
    return p;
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
      // added from now on goes to the trail at once
      made.current = live.current = id;
      return sendQueued({
        queued: now.current.filter((x) => !x.saved),
        current: () => now.current,
        send: (d) => send(id, d),
        sending: (key) => sending.current.get(key),
      });
    },
  };
}
