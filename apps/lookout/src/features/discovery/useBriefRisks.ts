import type { BriefRisk } from '@teamtrail/core';
import { useState } from 'react';
import { useLiveLoad } from '../../hooks/useLiveLoad';
import { apiBase } from '../../lib/apiBase';
import { responseError } from '../../lib/responseError';
import { trustChanged } from '../../lib/trustChanged';

const api = `${apiBase()}/briefs/risks`;

async function fetchRisks(mapId?: string): Promise<BriefRisk[]> {
  if (!mapId) return [];
  const r = await fetch(`${api}?mapId=${encodeURIComponent(mapId)}`);
  return r.ok ? ((await r.json()) as { risks: BriefRisk[] }).risks : [];
}

/** What a reload follows: the brief, the criteria agents write (and their risk links with them), approved rules. */
const follows = (path: string) =>
  path.startsWith('briefs/') || path.startsWith('criteria/') || path === 'verification.json';

/**
 * Where each risk of a trail's brief stands (core briefRisks.ts), live, with the trail lead's Accept the risk and its
 * undo. Both resolve to an error to show, or undefined.
 */
export function useBriefRisks(mapId?: string) {
  const [risks, setRisks] = useState<BriefRisk[]>([]);
  const { reload, pushed } = useLiveLoad({
    view: mapId,
    load: () => fetchRisks(mapId),
    show: setRisks,
    failed: () => setRisks([]),
    changed: follows,
    events: { trust: (data) => trustChanged(data).approvals },
  });
  const post = async (path: 'accept' | 'reopen', body: { risk: string; reason?: string }) => {
    const r = await fetch(`${api}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mapId, ...body }),
    }).catch(() => undefined);
    const error = await responseError(r);
    if (error) return (reload(), error);
    pushed();
    setRisks(((await r!.json()) as { risks: BriefRisk[] }).risks);
    return undefined;
  };
  return {
    risks,
    accept: (risk: string, reason: string) => post('accept', { risk, reason }),
    reopen: (risk: string) => post('reopen', { risk }),
  };
}

export type BriefRisksApi = ReturnType<typeof useBriefRisks>;
