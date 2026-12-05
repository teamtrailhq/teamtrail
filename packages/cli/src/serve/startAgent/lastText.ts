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
