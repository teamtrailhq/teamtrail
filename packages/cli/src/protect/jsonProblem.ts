/** A line and column from the parser's position, for runtimes whose message names only the position. */
function fromPosition(text: string, at: number) {
  const before = text.slice(0, at);
  return { line: before.split('\n').length, column: before.length - before.lastIndexOf('\n') };
}

/**
 * Why `text` isn't valid JSON, in words with the line to look at (`it isn't valid JSON near line 11, column 3`). Node
 * names the line and column itself; older runtimes give a position; some errors give neither, and then the token.
 */
export function jsonProblem(text: string, error: unknown): string {
  if (text.startsWith('﻿')) return 'it starts with a byte order mark (BOM): save it as UTF-8 without one';
  const message = String((error as Error)?.message ?? error);
  const lc = /line (\d+) column (\d+)/.exec(message);
  const pos = /position (\d+)/.exec(message);
  const where = lc ? { line: Number(lc[1]), column: Number(lc[2]) } : pos && fromPosition(text, Number(pos[1]));
  if (where)
    return `it isn't valid JSON near line ${where.line}, column ${where.column} (a trailing comma or a comment?)`;
  const token = /Unexpected token '([^']*)'/.exec(message);
  return token ? `it isn't valid JSON (unexpected ${token[1]})` : "it isn't valid JSON";
}
