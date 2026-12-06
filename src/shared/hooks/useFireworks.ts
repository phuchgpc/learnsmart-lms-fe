import {useCallback, useEffect, useRef} from 'react';
import {launchFireworks} from '../motion/fireworks';

/**
 * `fire(durationMs)` sets off fireworks over the screen; a new call replaces the running show,
 * and leaving the page stops it.
 */
export function useFireworks() {
  const stop = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stop.current?.();
      stop.current = null;
    },
    [],
  );

  return useCallback((durationMs: number) => {
    stop.current?.();
    stop.current = launchFireworks(durationMs);
  }, []);
}
