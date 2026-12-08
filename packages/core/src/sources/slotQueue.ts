/**
 * Runs tasks at most `most` at a time, the rest waiting in the order they came: so thirty uploads at once start no
 * more than `most` worker threads, each with its own copy of the bundle and the file.
 */
export function slotQueue(most: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  const release = () => {
    running--;
    waiting.shift()?.();
  };
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (running >= most) await new Promise<void>((go) => waiting.push(go));
    running++;
    try {
      return await task();
    } finally {
      release();
    }
  };
}
