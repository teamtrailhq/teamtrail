import { summary } from '../summaryLayout';
import type { ClaudeProtection } from './protectClaude';

const { pad: PAD, whole } = summary;
const WHY = [
  "Claude Code's own file tools can't read or change it; Teamtrail's own MCP server still can.",
  "That is best effort unless Claude Code's sandbox is on: without it, a shell command (cat) can still read the folder.",
];

/** What `connect` prints about the config folder for Claude Code: exactly what it added, and how to take it out. */
export function claudeProtectionLines(p: ClaudeProtection, dirs: string[]): string[] {
  const folder = dirs.join(' and ');
  switch (p.kind) {
    case 'added':
      return [
        `  Config folder   protected · ${folder}`,
        `${PAD}Added to ${p.file}:`,
        ...p.added.map((a) => whole(`${PAD}+ ${a}`)),
        ...WHY.map((w) => `${PAD}${w}`),
        `${PAD}To remove: delete those entries; connect with --no-protect-config to skip this.`,
      ];
    case 'unchanged':
      return [
        `  Config folder   already protected · ${folder}`,
        `${PAD}Deny rules in ${p.file}. To remove: delete the entries naming it; --no-protect-config skips this.`,
      ];
    case 'pattern-path':
      return [
        `  Config folder   not protected: its path has characters Claude Code would read as a pattern`,
        `${PAD}(* ? [ ] { } ( ) \\ !), so a rule could match something else. Add these by hand, written for your folder:`,
        ...p.rules.map((r) => whole(`${PAD}+ ${r}`)),
      ];
    case 'unreadable':
      return [
        `  Config folder   not protected: ${p.file} was left as it is`,
        `${PAD}Why: ${p.why}.`,
        `${PAD}Fix the file and run connect again, or add these to it by hand:`,
        ...p.rules.map((r) => whole(`${PAD}+ ${r}`)),
      ];
    default: {
      const never: never = p;
      return never;
    }
  }
}
