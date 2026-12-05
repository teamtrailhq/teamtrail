import type { ReactNode } from 'react';

/** A setup step's footer: the way out on the left (Back, Skip), the step's one primary action on the right. */
export function SetupFooter({ left, right }: { left?: ReactNode; right: ReactNode }) {
  return (
    <footer className="setup-foot">
      <span className="setup-foot-left">{left}</span>
      <span className="setup-foot-right">{right}</span>
    </footer>
  );
}
