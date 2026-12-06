import { useState } from 'react';
import { Select } from '../../components/ui';
import { setStartModel, startModel } from '../../lib/startModel';

const LABEL: Record<string, string> = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };

/**
 * Which model Start the trail runs Claude Code on: its own default, or Opus, Sonnet or Haiku (the latest of each),
 * kept in this browser. Teamtrail never picks one itself. The house dropdown, sized like the buttons beside it.
 */
export function StartModelPick({ models }: { models: string[] }) {
  const [model, setModel] = useState(startModel);
  if (!models.length) return null;
  const options = [
    { value: '', label: 'Claude Code’s default' },
    ...models.map((m) => ({ value: m, label: LABEL[m] ?? m })),
  ];
  return (
    <span className="start-model">
      <span className="start-model-label">Model</span>
      <Select
        aria-label="Model to run"
        value={model}
        options={options}
        onChange={(m) => {
          setModel(m);
          setStartModel(m);
        }}
      />
    </span>
  );
}
