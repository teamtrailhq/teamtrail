import { FLOW_LIMITS, FLOW_ROLES, type FlowStep } from '../model/flow';

/** A path inside the app: starts with one `/`, no scheme or host, no control characters. */
const APP_PATH = /^\/(?!\/)[^\s\\]*$/;
/** A key or combination Playwright knows by name: letters, digits and `+`. */
const KEY = /^[A-Za-z0-9]+(?:\+[A-Za-z0-9]+)*$/;
const control = (s: string) => [...s].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f);

function argsOf(s: FlowStep): string[] {
  if (s.kind === 'goto' || s.kind === 'expect-url') return [s.path];
  if (s.kind === 'click') return [s.name];
  if (s.kind === 'fill') return [s.label, s.text];
  if (s.kind === 'press') return [s.key];
  return [s.text];
}

function stepProblem(s: FlowStep, n: number): string | undefined {
  const at = `step ${n + 1} (${s.kind})`;
  const args = argsOf(s);
  if (args.some((a) => !a.trim() && s.kind !== 'fill')) return `${at} is empty`;
  if (args.some((a) => a.length > FLOW_LIMITS.chars)) return `${at} is longer than ${FLOW_LIMITS.chars} characters`;
  if (args.some(control)) return `${at} holds a line break or control character`;
  if ((s.kind === 'goto' || s.kind === 'expect-url') && !APP_PATH.test(s.path))
    return `${at} needs a path in the app, like /changelog, not a URL`;
  if (s.kind === 'click' && !FLOW_ROLES.includes(s.role)) return `${at} needs a role: ${FLOW_ROLES.join(', ')}`;
  if (s.kind === 'press' && !KEY.test(s.key)) return `${at} needs a key like Enter or Control+A`;
  return undefined;
}

/**
 * Why a flow can't be walked as written, or undefined: it opens a page first, checks something the user would see,
 * and stays within the limits. Deterministic, so an agent is told the same thing every time.
 */
export function flowProblem(steps: FlowStep[]): string | undefined {
  if (!steps.length) return 'a flow needs at least one step';
  if (steps.length > FLOW_LIMITS.steps) return `a flow has at most ${FLOW_LIMITS.steps} steps`;
  if (steps[0].kind !== 'goto') return 'a flow starts by opening a page (goto)';
  if (!steps.some((s) => s.kind === 'expect-text' || s.kind === 'expect-url'))
    return 'a flow checks what the user sees: add expect-text or expect-url';
  for (const [i, s] of steps.entries()) {
    const problem = stepProblem(s, i);
    if (problem) return problem;
  }
  return undefined;
}
