import { type AgentRunsView, loadAgentRuns } from './agentRuns';

const BUSY_MS = 3000;
const IDLE_MS = 15000;

type Listener = (v: AgentRunsView | undefined) => void;

let view: AgentRunsView | undefined;
const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | undefined;

const running = () => !!view?.runs.some((r) => r.state === 'running' || r.state === 'stopping');

/** Reads `GET /start-agent` now and tells every listener; then again in a few seconds while a run is on. */
export async function reloadAgentRuns() {
  view = await loadAgentRuns();
  for (const l of listeners) l(view);
  if (timer) clearTimeout(timer);
  if (listeners.size) timer = setTimeout(() => void reloadAgentRuns(), running() ? BUSY_MS : IDLE_MS);
}

/**
 * One reader of this Lookout's background runs for the whole page, however many views show them (the map's banner,
 * setup, the header's spend), so they agree and the page holds one poll. Stops when nothing listens.
 */
export function subscribeAgentRuns(l: Listener): () => void {
  listeners.add(l);
  if (listeners.size === 1) void reloadAgentRuns();
  else l(view);
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) clearTimeout(timer);
  };
}
