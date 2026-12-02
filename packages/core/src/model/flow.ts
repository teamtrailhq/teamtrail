/**
 * User flows: the steps a person takes in the running app to see one acceptance criterion hold, written with the
 * criteria before the work starts and confirmed with them, then walked by Teamtrail with Playwright (flows/).
 * Declarative on purpose: Teamtrail writes the browser test from these steps, so no agent-written code runs, and the
 * trail lead reads steps, not a test file.
 */

/** The roles a click may name, as a screen reader would: the button "Save", the link "Changelog". */
export const FLOW_ROLES = [
  'button',
  'link',
  'checkbox',
  'radio',
  'tab',
  'menuitem',
  'option',
  'textbox',
  'combobox',
  'switch',
] as const;
export type FlowRole = (typeof FLOW_ROLES)[number];

export type FlowStep =
  /** Open a page of the app by its path (`/changelog`): always the app Teamtrail started, never another site. */
  | { kind: 'goto'; path: string }
  | { kind: 'click'; role: FlowRole; name: string }
  /** Type into the field with this label. */
  | { kind: 'fill'; label: string; text: string }
  /** A key or combination: `Enter`, `Escape`, `Control+A`. */
  | { kind: 'press'; key: string }
  /** The page shows this text. */
  | { kind: 'expect-text'; text: string }
  /** The page's path (and query) is this. */
  | { kind: 'expect-url'; path: string };

export type FlowStepKind = FlowStep['kind'];
export const FLOW_STEP_KINDS: FlowStepKind[] = ['goto', 'click', 'fill', 'press', 'expect-text', 'expect-url'];

/** At most this many steps per flow, each argument at most this long. */
export const FLOW_LIMITS = { steps: 30, chars: 200 } as const;
