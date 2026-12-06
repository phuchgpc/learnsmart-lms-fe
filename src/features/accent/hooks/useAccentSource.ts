import {use, useLayoutEffect} from 'react';
import {AccentContext} from '../model/accentContext';

/**
 * Wears a group's accent color while the calling layout is mounted: black while `isLoading`,
 * then `color` (null / undefined = the LearnSmart default). Hands the app back to the default
 * when the layout unmounts.
 */
export function useAccentSource(isLoading: boolean, color: string | null | undefined) {
  const setSource = use(AccentContext);
  useLayoutEffect(() => {
    setSource(isLoading ? {status: 'loading'} : {status: 'ready', color: color ?? null});
    return () => setSource(null);
  }, [setSource, isLoading, color]);
}
