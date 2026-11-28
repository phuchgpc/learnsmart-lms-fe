import {apiUrl, authFetch} from './authFetch';
import {toApiError} from './errors';

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** JSON-serialized unless FormData / URLSearchParams (the browser sets their Content-Type). */
  body?: unknown;
  query?: Query;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Let the request finish after the page closes (progress reports). Body ≤ 64 KB. */
  keepalive?: boolean;
}

/**
 * JSON request to the REST API ({HOST}/api/v1). Throws `ApiError` on non-2xx and
 * `NetworkError` when the server is unreachable. Empty bodies (204, 202 without JSON)
 * resolve to `undefined`.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** File download from the REST API (e.g. import templates): blob + server file name. */
export async function apiDownload(
  path: string,
  options: RequestOptions = {},
): Promise<{blob: Blob; filename: string | null}> {
  const response = await send(path, options);
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const filename = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ?? null;
  return {blob: await response.blob(), filename: filename && decodeURIComponent(filename)};
}

async function send(
  path: string,
  {method = 'GET', body, query, headers, signal, keepalive}: RequestOptions,
) {
  const requestHeaders = new Headers({Accept: 'application/json', ...headers});

  let payload: BodyInit | undefined;
  if (body instanceof FormData || body instanceof URLSearchParams) {
    payload = body;
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const response = await authFetch(withQuery(apiUrl(path), query), {
    method,
    headers: requestHeaders,
    body: payload,
    signal,
    keepalive,
  });
  if (!response.ok) throw await toApiError(response);
  return response;
}

function withQuery(url: string, query: Query | undefined): string {
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}
