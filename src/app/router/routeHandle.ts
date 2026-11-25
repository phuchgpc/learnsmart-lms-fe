import {useMatches} from 'react-router';
import type {Permission} from '@/features/auth';

/** Metadata attached to a route via `handle` — declared as data in routes.tsx. */
export interface RouteHandle {
  /** Document title segment (from content/vi). */
  title?: string;
  /** Permission required to render this route and its children. */
  requires?: Permission;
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
