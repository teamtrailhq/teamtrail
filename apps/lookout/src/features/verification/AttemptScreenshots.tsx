import type { VerificationAttempt } from '@teamtrail/core';
import { AttemptShot } from './AttemptShot';

/**
 * The screenshots the agent gave as criteria evidence, copied when it submitted: shown on a click, since they can be
 * large. Like every claim, they show what the agent says the result looks like; nothing here checked them.
 */
export function AttemptScreenshots({ attempt }: { attempt: VerificationAttempt }) {
  if (!attempt.screenshots?.length) return null;
  return (
    <ul className="vf-shots" aria-label="Screenshots, the agent's word">
      {attempt.screenshots.map((s) => (
        <AttemptShot key={s.criterion} s={s} />
      ))}
    </ul>
  );
}
