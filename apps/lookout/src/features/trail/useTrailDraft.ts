import { trailTextProblem } from '@teamtrail/core';
import { useState } from 'react';
import { assumptionLines } from '../../lib/assumptionLines';
import { useSourceDrafts } from '../sources';
import type { TrailSeed } from './trailSeed';

export type NewTrailInput = { title: string; destination: string; notes: string; assumptions: string[] };

/**
 * A trail being written before it exists: its name, goal (the destination), notes, assumptions and sources. `input`
 * is what Create trail charts; `ready` says whether it may (a name and a goal, nothing past its limit); `typed`
 * whether anything would be lost by closing.
 */
export function useTrailDraft(seed?: TrailSeed) {
  const [title, setTitle] = useState(seed?.title ?? '');
  const [dest, setDest] = useState(seed?.destination ?? '');
  const [notes, setNotes] = useState(seed?.notes ?? '');
  const [assumptions, setAssumptions] = useState(seed?.assumptions.join('\n') ?? '');
  const sources = useSourceDrafts();
  const input: NewTrailInput = {
    title: title.trim(),
    destination: dest.trim(),
    notes: notes.trim(),
    assumptions: assumptionLines(assumptions),
  };
  const tooLong = trailTextProblem(input);
  return {
    fields: { title, setTitle, dest, setDest, notes, setNotes, assumptions, setAssumptions },
    sources,
    input,
    tooLong,
    ready: !!input.title && !!input.destination && !tooLong,
    typed: !!(title.trim() || dest.trim() || notes.trim() || assumptions.trim() || sources.drafts.length),
  };
}

export type TrailDraft = ReturnType<typeof useTrailDraft>;
