import {isRouteErrorResponse, useRouteError} from 'react-router';
import {ErrorState} from '@/shared/components/ErrorState';
import NotFoundPage from '../pages/NotFoundPage';

/** Router-level error element: 404 responses get the not-found page, anything else a reload prompt. */
export function RouteErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  return <ErrorState error={error} headingLevel={1} onRetry={() => window.location.reload()} />;
}
