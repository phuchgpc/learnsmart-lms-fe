import {apiUrl, authFetch} from './authFetch';
import {toApiError} from './errors';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Serialized as JSON unless it is FormData / URLSearchParams. */
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

/**
 * JSON request helper for hand-typed endpoints. Throws `ApiError` on non-2xx,
 * `NetworkError` when the server is unreachable. Returns `undefined` for 204.
 *
 * Prefer the generated, typed `apiClient` once the OpenAPI schema is available.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {method = 'GET', body, query, signal} = options;
  const headers = new Headers({Accept: 'application/json'});

  let payload: BodyInit | undefined;
  if (body instanceof FormData || body instanceof URLSearchParams) {
    payload = body;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const response = await authFetch(withQuery(apiUrl(path), query), {
    method,
    headers,
    body: payload,
    signal,
  });

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function withQuery(url: string, query: RequestOptions['query']): string {
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}
