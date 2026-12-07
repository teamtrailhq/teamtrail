import { useState } from 'react';
import { Select } from '../../components/ui';
import { setStartAgents, startAgents } from '../../lib/startAgents';

/**
 * How many agents Start the trail runs at once, each on its own ticket, kept in this browser. More start only while
 * ready tickets wait that nobody holds. Without a worktree per ticket, the extra ones take only work that changes no
 * code (research, decisions, reviews), said in the label's tip.
 */
export function StartAgentsPick({ most, worktrees }: { most: number; worktrees: boolean }) {
  const [agents, setAgents] = useState(() => Math.min(startAgents(), most));
  if (most < 2) return null;
  const options = Array.from({ length: most }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
  const tip = worktrees
    ? 'Each agent takes its own ticket in its own worktree. More start only while ready tickets wait.'
    : 'Each agent takes its own ticket. Without a worktree per ticket (Settings → Where agents work), the extra agents take only research, decisions and reviews, so no two change the same checkout.';
  return (
    <span className="start-model" title={tip}>
      <span className="start-model-label">Agents</span>
      <Select
        aria-label="Agents at once"
        value={String(agents)}
        options={options}
        onChange={(v) => {
          setAgents(Number(v));
          setStartAgents(Number(v));
        }}
      />
    </span>
  );
}
