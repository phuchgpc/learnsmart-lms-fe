/**
 * Backend endpoint paths (relative to env.apiBaseUrl).
 *
 * TODO(schema): paths follow SAD 5.1; confirm each against the backend OpenAPI schema
 * (`npm run gen:api`) and switch callers to the typed `apiClient` once it is generated.
 */
export const endpoints = {
  auth: {
    token: '/api/auth/token/',
    refresh: '/api/auth/token/refresh/',
    revoke: '/api/auth/token/revoke/',
    me: '/api/auth/me/',
    changePassword: '/api/auth/password/change/',
  },
} as const;

/** Endpoints that must never trigger the 401 → refresh → retry cycle. */
export const AUTH_FLOW_PATHS: readonly string[] = [
  endpoints.auth.token,
  endpoints.auth.refresh,
  endpoints.auth.revoke,
];
