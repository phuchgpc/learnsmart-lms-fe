import {env} from '@/config/env';
import {tokenStore} from '@/lib/auth/tokenStore';
import {AUTH_FLOW_PATHS, endpoints} from './endpoints';
import {NetworkError} from './errors';

/**
 * `fetch` with the session rules of SAD 5.3, shared by every API call
 * (and passed to openapi-fetch as its `fetch`):
 * - sends cookies (refresh token cookie lives on the backend host),
 * - attaches `Authorization: Bearer <access token>`,
 * - on 401: refreshes once (single-flight across concurrent requests) and retries once;
 *   if the refresh fails, the token is cleared and the auth context signs the user out.
 */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, {...init, credentials: 'include'});
  const retryRequest = request.clone();

  const response = await send(request);
  if (response.status !== 401 || isAuthFlowRequest(request)) return response;

  const refreshed = await refreshAccessToken();
  if (!refreshed) {
    tokenStore.clear();
    return response;
  }
  return send(retryRequest);
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Exchange the refresh cookie for a new access token (the backend rotates the cookie).
 * Concurrent callers share one request. Resolves `false` when there is no valid session.
 */
export function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= doRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function doRefresh(): Promise<boolean> {
  try {
    const response = await fetch(apiUrl(endpoints.auth.refresh), {
      method: 'POST',
      credentials: 'include',
      headers: {Accept: 'application/json'},
    });
    if (!response.ok) return false;
    // TODO(schema): confirm the token field name of the refresh response.
    const data = (await response.json()) as {access_token?: string};
    if (!data.access_token) return false;
    tokenStore.set(data.access_token);
    return true;
  } catch {
    return false;
  }
}

async function send(request: Request): Promise<Response> {
  const token = tokenStore.get();
  if (token) request.headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(request);
  } catch (error) {
    throw new NetworkError(error);
  }
}

function isAuthFlowRequest(request: Request): boolean {
  const {pathname} = new URL(request.url);
  return AUTH_FLOW_PATHS.some(path => pathname.endsWith(path));
}

export function apiUrl(path: string): string {
  return `${env.apiBaseUrl}${path}`;
}
