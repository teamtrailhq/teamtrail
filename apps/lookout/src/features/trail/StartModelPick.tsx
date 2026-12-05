import { useState } from 'react';
import { setStartModel, startModel } from '../../lib/startModel';

const LABEL: Record<string, string> = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };

/**
 * Which model Start the trail runs Claude Code on: its own default, or Opus, Sonnet or Haiku (the latest of each),
 * kept in this browser. Teamtrail never picks one itself.
 */
export function StartModelPick({ models }: { models: string[] }) {
  const [model, setModel] = useState(startModel);
  if (!models.length) return null;
  return (
    <label className="start-model t-meta">
      Model{' '}
      <select
        value={model}
        onChange={(e) => {
          setModel(e.target.value);
          setStartModel(e.target.value);
        }}
      >
        <option value="">Claude Code’s default</option>
        {models.map((m) => (
          <option key={m} value={m}>
            {LABEL[m] ?? m}
          </option>
        ))}
      </select>
    </label>
  );
}
