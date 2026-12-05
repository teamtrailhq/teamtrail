import type { SessionUsage } from '@teamtrail/core';
import { Readout } from '../../components/ui';
import { tokens, usd } from '../../lib';
import { billingNote } from '../../lib/billingNote';
import { useAgentRuns } from '../trail/useAgentRuns';

/**
 * The trail's spend in the header: dollars, tokens, and whether it's a bill (billingNote.ts): "on your plan" when the
 * agents this Lookout ran on it are signed in with a Claude plan, "API key" when one runs on a key, else "estimate".
 */
export function SpendReadout(props: { usage: SessionUsage; mapId: string; sources: string[] }) {
  const runs = useAgentRuns().runs.filter((r) => r.trail === props.mapId);
  const note = billingNote(runs);
  const u = props.usage;
  return (
    <Readout
      className="spend"
      label="Spent"
      value={`${usd(u.costUsd)} · ${tokens(u.inputTokens + u.outputTokens)} tok · ${note.tag}`}
      title={['Model spend and tokens for this trail, across every session', note.text, ...props.sources].join('\n')}
    />
  );
}
