import fs from 'node:fs';

/**
 * Why a Claude Code settings file can't be read as a plain JSON object, in words with the line to look at
 * (`it isn't valid JSON near line 11, column 3`), or undefined when it can. A trailing comma or a comment is the usual
 * cause: Claude Code may accept them, but connect never rewrites a file it can't read exactly.
 */
export function settingsProblem(file: string): string | undefined {
  if (!fs.existsSync(file)) return undefined;
  const text = fs.readFileSync(file, 'utf8');
  try {
    const parsed: unknown = JSON.parse(text);
    const plain = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
    return plain ? undefined : "it isn't a JSON object";
  } catch (e) {
    const at = /position (\d+)/.exec(String((e as Error).message));
    if (!at) return "it isn't valid JSON";
    const before = text.slice(0, Number(at[1]));
    const line = before.split('\n').length;
    const column = before.length - before.lastIndexOf('\n');
    return `it isn't valid JSON near line ${line}, column ${column} (a trailing comma or a comment?)`;
  }
}
