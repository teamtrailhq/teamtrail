import { spawn } from 'node:child_process';

/** Kills a process and everything it started: its process group on POSIX, its tree on Windows. */
export function killTree(pid: number, sig: NodeJS.Signals) {
  try {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-pid, sig);
  } catch {
    // already gone
  }
}
