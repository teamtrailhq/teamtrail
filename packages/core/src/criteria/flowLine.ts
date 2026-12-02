import { FLOW_ROLES, FLOW_STEP_KINDS, type FlowRole, type FlowStep, type FlowStepKind } from '../model/flow';

const q = (s: string) => JSON.stringify(s);

/**
 * One step as the criteria file and the confirmation hash write it: the kind, then each argument as a JSON string,
 * so quotes, `#` and line breaks in what an agent wrote can never become structure. `click` names its role bare.
 */
export function flowStepLine(s: FlowStep): string {
  switch (s.kind) {
    case 'goto':
    case 'expect-url':
      return `${s.kind} ${q(s.path)}`;
    case 'click':
      return `click ${s.role} ${q(s.name)}`;
    case 'fill':
      return `fill ${q(s.label)} ${q(s.text)}`;
    case 'press':
      return `press ${q(s.key)}`;
    case 'expect-text':
      return `expect-text ${q(s.text)}`;
    default: {
      const unknown: never = s;
      throw new Error(`unknown flow step ${(unknown as { kind?: string }).kind}`);
    }
  }
}

const LINE = /^([a-z-]+)(?:\s+([a-z]+))?((?:\s+"(?:[^"\\]|\\.)*")+)$/;
const STRING = /"(?:[^"\\]|\\.)*"/g;

function strings(rest: string): string[] | undefined {
  try {
    return (rest.match(STRING) ?? []).map((s) => JSON.parse(s) as unknown).filter((s) => typeof s === 'string');
  } catch {
    return undefined;
  }
}

function stepOf(kind: FlowStepKind, role: string | undefined, args: string[]): FlowStep | undefined {
  const one = !role && args.length === 1 ? args[0] : undefined;
  if (kind === 'click')
    return role && FLOW_ROLES.includes(role as FlowRole) && args.length === 1
      ? { kind, role: role as FlowRole, name: args[0] }
      : undefined;
  if (kind === 'fill') return !role && args.length === 2 ? { kind, label: args[0], text: args[1] } : undefined;
  if (one === undefined) return undefined;
  if (kind === 'goto' || kind === 'expect-url') return { kind, path: one };
  if (kind === 'press') return { kind, key: one };
  return { kind: 'expect-text', text: one };
}

/** The step a line holds, as flowStepLine writes it; undefined for anything else, which the reader skips. */
export function parseFlowLine(line: string): FlowStep | undefined {
  const m = LINE.exec(line.trim());
  if (!m || !FLOW_STEP_KINDS.includes(m[1] as FlowStepKind)) return undefined;
  const args = strings(m[3]);
  return args ? stepOf(m[1] as FlowStepKind, m[2], args) : undefined;
}
