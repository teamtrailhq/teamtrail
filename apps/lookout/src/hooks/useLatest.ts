import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * A function that stays the same across renders and always calls the `fn` of the latest render: for an Undo kept
 * after a save, which must send over the file as it is loaded now, not as it was when the save began.
 */
export function useLatest<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}
