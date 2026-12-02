import type { FlowStep } from '@teamtrail/core';

/** One step as a person reads it: `Open /changelog`, `Click the button "Save"`, `See "Release 2.0"`. */
export function flowStepText(s: FlowStep): string {
  switch (s.kind) {
    case 'goto':
      return `Open ${s.path}`;
    case 'click':
      return `Click the ${s.role} “${s.name}”`;
    case 'fill':
      return `Type “${s.text}” into “${s.label}”`;
    case 'press':
      return `Press ${s.key}`;
    case 'expect-text':
      return `See “${s.text}”`;
    case 'expect-url':
      return `Be at ${s.path}`;
    default: {
      const unknown: never = s;
      return String((unknown as { kind?: string }).kind);
    }
  }
}
