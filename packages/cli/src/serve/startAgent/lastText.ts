/**
 * The last thing worth showing from a line of Claude Code's stream-json output: the agent's own text, or the run's
 * result. Anything else (tool calls, their output, system lines) says nothing, so only the agent's words reach the
 * Lookout, cut to one line.
 */
export function lastText(line: string): string | undefined {
  let event: unknown;
  try {
    event = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (!event || typeof event !== 'object') return undefined;
  const e = event as { type?: unknown; result?: unknown; message?: { content?: unknown } };
  if (e.type === 'result' && typeof e.result === 'string') return oneLine(e.result);
  if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) return undefined;
  const texts = (e.message.content as { type?: unknown; text?: unknown }[])
    .filter((c) => c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text as string);
  return texts.length ? oneLine(texts.join(' ')) : undefined;
}

function oneLine(s: string) {
  const t = s.replace(/\s+/g, ' ').trim();
  if (!t) return undefined;
  return t.length > 200 ? `${t.slice(0, 199)}…` : t;
}

/**
 * What Claude Code says of itself when it starts (the stream's `init` line): the model it runs on and how it is paid
 * for. `apiKeySource: none` means signed in with a Claude plan, so its spend is an estimate at API prices, not a bill;
 * any other source is an API key, billed at about those prices.
 */
export function runStart(line: string): { model?: string; billing: 'plan' | 'api' } | undefined {
  let e: { type?: unknown; subtype?: unknown; model?: unknown; apiKeySource?: unknown };
  try {
    e = JSON.parse(line) as typeof e;
  } catch {
    return undefined;
  }
  if (e?.type !== 'system' || e.subtype !== 'init' || typeof e.apiKeySource !== 'string') return undefined;
  const billing = e.apiKeySource === 'none' ? ('plan' as const) : ('api' as const);
  return typeof e.model === 'string' ? { model: e.model, billing } : { billing };
}
