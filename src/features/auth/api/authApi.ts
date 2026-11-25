import {apiUrl, refreshAccessToken} from '@/lib/api/authFetch';
import {endpoints} from '@/lib/api/endpoints';
import {NetworkError, toApiError} from '@/lib/api/errors';
import {apiRequest} from '@/lib/api/request';
import {tokenStore} from '@/lib/auth/tokenStore';
import type {CurrentUser, LoginCredentials} from '../model/types';

/**
 * TODO(schema): request/response shapes follow SAD 5.3 (OAuth2 via django-oauth-toolkit,
 * refresh token in an HttpOnly cookie). Confirm field names against the OpenAPI schema.
 */
interface TokenResponse {
  access_token: string;
}

interface MeResponse {
  id: string;
  email: string;
  full_name: string;
  role: CurrentUser['role'];
  modules?: CurrentUser['modules'];
}

export const authApi = {
  /** Email is case-insensitive (SAD 2): always sent lower-cased. */
  async login({email, password}: LoginCredentials): Promise<void> {
    let response: Response;
    try {
      response = await fetch(apiUrl(endpoints.auth.token), {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({email: email.trim().toLowerCase(), password}),
      });
    } catch (error) {
      throw new NetworkError(error);
    }
    if (!response.ok) throw await toApiError(response);
    const data = (await response.json()) as TokenResponse;
    tokenStore.set(data.access_token);
  },

  /** Restore a session from the refresh cookie (app start / reload). */
  restoreSession(): Promise<boolean> {
    return refreshAccessToken();
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<void>(endpoints.auth.revoke, {method: 'POST'});
    } finally {
      tokenStore.clear();
    }
  },

  async me(): Promise<CurrentUser> {
    const data = await apiRequest<MeResponse>(endpoints.auth.me);
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
      modules: data.modules ?? [],
    };
  },
};
