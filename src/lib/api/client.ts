import createClient from 'openapi-fetch';
import {env} from '@/config/env';
import {authFetch} from './authFetch';
import type {paths} from './schema';

/**
 * Typed API client generated from the backend OpenAPI schema.
 * Shares session handling (Bearer token, refresh, retry) with `apiRequest` via `authFetch`.
 *
 * Usage: const {data, error} = await apiClient.GET('/api/courses/{id}/', {params: {path: {id}}});
 */
export const apiClient = createClient<paths>({
  baseUrl: env.apiBaseUrl,
  fetch: authFetch,
});
