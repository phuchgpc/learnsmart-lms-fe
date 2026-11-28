import {useCallback, useRef, useSyncExternalStore} from 'react';

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

/**
 * Show one element full screen (Fullscreen API). Put `ref` on the element. `isSupported` is
 * false where the browser only allows video full screen (iPhone Safari): hide the control.
 */
export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const isSupported = useSyncExternalStore(
    subscribe,
    () => document.fullscreenEnabled,
    () => false,
  );

  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen().catch(() => undefined);
  }, []);

  return {ref, isSupported, toggle};
}
