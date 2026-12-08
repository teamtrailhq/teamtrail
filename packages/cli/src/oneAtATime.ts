/**
 * Runs the calls made through it one after another, each starting once the one before it ended, failed or not.
 * Connect replaces Claude Code's registration in three steps (add, remove, add); two connects at once (two tabs,
 * the Lookout following its version while Connect is clicked) would interleave them and report a false failure.
 */
export function oneAtATime() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const run = last.then(task, task);
    last = run.catch(() => undefined);
    return run;
  };
}
