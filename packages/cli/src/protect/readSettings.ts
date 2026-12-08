import fs from 'node:fs';
import { jsonProblem } from './jsonProblem';

/** A Claude Code settings file as a plain JSON object (`{}` when there is none), or why it can't be read as one. */
export type SettingsRead = { settings: Record<string, unknown> } | { problem: string };

/**
 * Reads a Claude Code settings file once. Every failure, reading or parsing, comes back as a `problem` in words with
 * the line to look at, never thrown: connect goes on and says why it left the file alone.
 */
export function readSettingsFile(file: string): SettingsRead {
  if (!fs.existsSync(file)) return { settings: {} };
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return { problem: `it can't be read (${(e as NodeJS.ErrnoException).code ?? 'error'})` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { problem: jsonProblem(text, e) };
  }
  const plain = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  return plain ? { settings: parsed as Record<string, unknown> } : { problem: "it isn't a JSON object" };
}

/** A Claude Code settings file as a plain JSON object: `{}` when there is none, undefined when it isn't one. */
export function readSettings(file: string): Record<string, unknown> | undefined {
  const r = readSettingsFile(file);
  return 'settings' in r ? r.settings : undefined;
}
