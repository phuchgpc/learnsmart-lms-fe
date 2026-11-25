/**
 * Error contract from the backend (SAD 5.9):
 *   { "code": "...", "message": "...", "fields": { "<field>": ["..."] } }
 * Messages are already in Vietnamese.
 */
export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string[] | string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message ?? `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code ?? 'unknown_error';
    this.fields = normalizeFields(body.fields);
  }
}

/** Thrown when the request never reached the server (offline, DNS, CORS…). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network request failed', {cause});
    this.name = 'NetworkError';
  }
}

function normalizeFields(fields: ApiErrorBody['fields']): Record<string, string> {
  if (!fields) return {};
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.join(' ') : value,
    ]),
  );
}

export async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> = {};
  try {
    body = (await response.json()) as Partial<ApiErrorBody>;
  } catch {
    // Non-JSON error body (proxy error page, empty 502…): keep defaults.
  }
  return new ApiError(response.status, body);
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
