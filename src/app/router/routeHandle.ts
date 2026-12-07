import {useMatches, type Params} from 'react-router';
import type {Permission} from '@/features/auth';

/** Metadata attached to a route via `handle` — declared as data in routes.tsx. */
export interface RouteHandle {
  /** Document title segment (from content/vi). */
  title?: string;
  /** Permission required to render this route and its children. */
  requires?: Permission;
  /**
   * Where the top bar's "Back" goes. A page that sets it is a focused task (a lesson): the
   * top bar's center shows only "Back" instead of the area and main navigation.
   */
  back?: (params: Readonly<Params>) => string;
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null;
}

/** Handles of every matched route, outermost first. */
export function useRouteHandles(): RouteHandle[] {
  return useMatches()
    .map(match => match.handle)
    .filter(isRouteHandle);
}

/** The "Back" target of the innermost matched route that sets one; null when none does. */
export function useBackHref(): string | null {
  const matches = useMatches();
  for (const match of [...matches].reverse()) {
    if (isRouteHandle(match.handle) && match.handle.back) return match.handle.back(match.params);
  }
  return null;
}
