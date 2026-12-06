/** How a change reaches work already under way: when the ticket finishes, from the next claim, or told to its agent. */
export type UnderWayKind = 'finish' | 'claim' | 'told';

const ONE: Record<UnderWayKind, string> = {
  finish: 'The change counts for it when it finishes.',
  claim: 'It keeps what it started with; the change counts from the next ticket claimed.',
  told: 'Its agent is told at its next progress report.',
};

const MANY: Record<UnderWayKind, string> = {
  finish: 'The change counts for them when they finish.',
  claim: 'They keep what they started with; the change counts from the next ticket claimed.',
  told: 'Their agents are told at their next progress report.',
};

/** The sentence after the tickets in progress a settings change reaches. */
export const underWayLine = (kind: UnderWayKind, count: number) => (count === 1 ? ONE : MANY)[kind];
