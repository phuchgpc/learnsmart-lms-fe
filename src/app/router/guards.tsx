import type {ReactNode} from 'react';
import {Navigate, Outlet, useLocation, type Location} from 'react-router';
import {useAuth, usePermissions} from '@/features/auth';
import {LoadingState} from '@/shared/components/LoadingState';
import {ForbiddenPage} from '../pages/ForbiddenPage';
import {homePathFor} from './homePath';
import {paths} from './paths';
import {useRouteHandles} from './routeHandle';

interface FromState {
  from?: Location;
}

interface GuardProps {
  /** Shown while the session is being restored. Defaults to a full-page spinner. */
  fallback?: ReactNode;
}

const FULL_PAGE_LOADING = <LoadingState isFullPage />;

/**
 * Private area: waits for session restore, sends anonymous users to /login (remembering
 * where they were going), and enforces every matched route's `handle.requires`.
 */
export function RequireAuth({fallback = FULL_PAGE_LOADING}: GuardProps) {
  const {status, user} = useAuth();
  const {can} = usePermissions();
  const location = useLocation();
  const handles = useRouteHandles();

  if (status === 'loading') return fallback;
  if (!user)
    return <Navigate to={paths.login} replace state={{from: location} satisfies FromState} />;

  const isAllowed = handles.every(handle => can(handle.requires));
  if (!isAllowed) {
    const home = homePathFor(user);
    // "/" belongs to learners; staff landing there go to their own home.
    if (location.pathname === paths.home && home !== paths.home)
      return <Navigate to={home} replace />;
    return <ForbiddenPage homeHref={home} />;
  }
  return <Outlet />;
}

/** Sign-in only: signed-in users are sent back to where they came from, or home. */
export function RequireGuest({fallback = FULL_PAGE_LOADING}: GuardProps) {
  const {status, user} = useAuth();
  const location = useLocation();

  if (status === 'loading') return fallback;
  if (user) {
    const from = (location.state as FromState | null)?.from;
    const target = from ? `${from.pathname}${from.search}${from.hash}` : homePathFor(user);
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
