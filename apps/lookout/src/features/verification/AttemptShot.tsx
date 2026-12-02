import type { AttemptScreenshot } from '@teamtrail/core';
import { ShotView } from './ShotView';

/** One screenshot the agent gave: kept (shown on a click) or not kept, with why. */
export function AttemptShot({ s }: { s: AttemptScreenshot }) {
  if ('problem' in s)
    return (
      <li className="vf-shot dim">
        {s.criterion} · <span className="t-code">{s.from}</span>: not kept, {s.problem}
      </li>
    );
  return (
    <li className="vf-shot">
      <span>
        {s.criterion} · <span className="t-code">{s.from}</span>
      </span>
      <ShotView file={s.file} alt={`Screenshot the agent gave for ${s.criterion}`} />
    </li>
  );
}
