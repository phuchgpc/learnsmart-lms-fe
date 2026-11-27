import {env} from '@/config/env';
import {tokenStore} from '@/lib/auth/tokenStore';
import {oauthEndpoints} from './endpoints';
import {NetworkError, toApiError} from './errors';

/**
 * OAuth2 password grant against django-oauth-toolkit (integration doc §2).
 * Bodies are application/x-www-form-urlencoded; the client is public (no secret).
 */
export interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: 'Bearer';
  scope: string;
}

async function postForm(
  path: string,
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): Promise<Response> {
  try {
    return await fetch(`${env.oauthBaseUrl}${path}`, {
      method: 'POST',
      headers: {Accept: 'application/json', 'Accept-Language': env.locale, ...headers},
      body: new URLSearchParams({client_id: env.oauthClientId, ...fields}),
    });
  } catch (error) {
    throw new NetworkError(error);
  }
}

async function requestTokens(
  fields: Record<string, string>,
  headers?: Record<string, string>,
): Promise<OAuthTokenResponse> {
  const response = await postForm(oauthEndpoints.token, fields, headers);
  if (!response.ok) throw await toApiError(response);
  const tokens = (await response.json()) as OAuthTokenResponse;
  tokenStore.setTokens({access: tokens.access_token, refresh: tokens.refresh_token});
  return tokens;
}

/** Sign in. Throws ApiError with the OAuth `error` as `code` (invalid_grant, account_locked…). */
export function passwordGrant(
  username: string,
  password: string,
  turnstileToken?: string,
): Promise<OAuthTokenResponse> {
  return requestTokens(
    {grant_type: 'password', username, password},
    turnstileToken ? {'X-Turnstile-Token': turnstileToken} : undefined,
  );
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Exchange the stored refresh token for new tokens (rotation: the new refresh token
 * replaces the old one). Concurrent callers share one request. `false` = no valid session;
 * the tokens are then cleared.
 */
export function refreshTokens(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    const refreshToken = tokenStore.getRefresh();
    if (!refreshToken) return false;
    try {
      await requestTokens({grant_type: 'refresh_token', refresh_token: refreshToken});
      return true;
    } catch (error) {
      // Offline: keep the refresh token for the next attempt; anything else ends the session.
      if (!(error instanceof NetworkError)) tokenStore.clear();
      return false;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** Sign out: revoke the refresh token (server-side), then forget both tokens. */
export async function revokeTokens(): Promise<void> {
  const token = tokenStore.getRefresh() ?? tokenStore.getAccess();
  try {
    if (token) await postForm(oauthEndpoints.revoke, {token});
  } catch {
    // Signing out locally must not depend on the network.
  } finally {
    tokenStore.clear();
  }
}
