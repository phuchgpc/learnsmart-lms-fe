import {env} from '@/config/env';
import {tokenStore} from '@/lib/auth/tokenStore';
import {NetworkError} from './errors';
import {refreshTokens} from './oauth';

/**
 * `fetch` with the session rules of integration doc §2.4 / §9, shared by every API call
 * (and passed to openapi-fetch as its `fetch`):
 * - adds `Authorization: Bearer <access token>` and `Accept-Language`,
 * - on 401 with a session: refreshes once (single-flight across parallel requests) and
 *   retries once; if the refresh fails the tokens are cleared and the app signs out.
 */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  if (!request.headers.has('Accept-Language')) request.headers.set('Accept-Language', env.locale);
  const retryRequest = request.clone();

  const response = await send(request);
  if (response.status !== 401 || !tokenStore.getRefresh()) return response;

  const refreshed = await refreshTokens();
  return refreshed ? send(retryRequest) : response;
}

async function send(request: Request): Promise<Response> {
  const token = tokenStore.getAccess();
  if (token) request.headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(request);
  } catch (error) {
    throw new NetworkError(error);
  }
}

export function apiUrl(path: string): string {
  return `${env.apiBaseUrl}${path}`;
}
