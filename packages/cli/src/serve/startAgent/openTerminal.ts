import { spawn } from 'node:child_process';

/** Opens the person's Terminal in `cwd` with `line` running in it, or says why it can't here. */
export type OpenTerminal = (o: { cwd: string; line: string }) => Promise<{ ok: true } | { ok: false; why: string }>;

/**
 * macOS's Terminal through `osascript`, every value passed as an argument (never spliced into the script): the
 * folder goes to the shell as AppleScript's `quoted form`, the line as written (callers build it with shellLine).
 * The window is the person's own, so they see the agent and stop it with Ctrl+C; Teamtrail keeps no hold on it.
 */
const SCRIPT = [
  'on run argv',
  'tell application "Terminal"',
  'activate',
  'do script "cd " & quoted form of (item 1 of argv) & " && " & (item 2 of argv)',
  'end tell',
  'end run',
];

export const openTerminal: OpenTerminal = (o) => {
  if (process.platform !== 'darwin') return Promise.resolve({ ok: false, why: 'only on macOS for now' });
  return new Promise((resolve) => {
    const args = SCRIPT.flatMap((l) => ['-e', l]).concat([o.cwd, o.line]);
    const p = spawn('/usr/bin/osascript', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (c: Buffer) => (err += c.toString()));
    p.on('error', () => resolve({ ok: false, why: "Terminal couldn't be opened" }));
    p.on('exit', (code) => {
      if (code === 0) return resolve({ ok: true });
      // -1743: the person declined to let Teamtrail control Terminal (System Settings → Privacy → Automation)
      if (err.includes('-1743')) return resolve({ ok: false, why: 'macOS didn’t allow Teamtrail to open Terminal' });
      resolve({ ok: false, why: "Terminal couldn't be opened" });
    });
  });
};
