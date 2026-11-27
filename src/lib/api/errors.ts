/**
 * Error bodies (integration doc §1, §2.3):
 * - REST API: { code, message, errors, request_id } — `code` drives logic, `message` is
 *   already translated (Accept-Language), `errors` holds field messages for validation_error.
 * - OAuth (/o/*):  { error, error_description } — English: never shown as is; map by code.
 */
export interface ApiErrorBody {
  code: string;
  message: string;
  errors?: Record<string, string[] | string> | null;
  request_id?: string;
}

interface OAuthErrorBody {
  error: string;
  error_description?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Field → message (multiple messages joined). Empty unless validation_error. */
  readonly fields: Record<string, string>;
  readonly requestId?: string;
  /** Seconds to wait, from `Retry-After` (429). */
  readonly retryAfter?: number;

  constructor(
    status: number,
    body: Partial<ApiErrorBody>,
    meta: {retryAfter?: number; isOAuth?: boolean} = {},
  ) {
    super(body.message ?? `HTTP ${status}`);
    this.name = meta.isOAuth ? 'OAuthError' : 'ApiError';
    this.status = status;
    this.code = body.code ?? 'unknown_error';
    this.fields = normalizeFields(body.errors);
    this.requestId = body.request_id;
    this.retryAfter = meta.retryAfter;
  }
}

/** The request never reached the server (offline, DNS, CORS…). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network request failed', {cause});
    this.name = 'NetworkError';
  }
}

function normalizeFields(errors: ApiErrorBody['errors']): Record<string, string> {
  if (!errors || typeof errors !== 'object') return {};
  return Object.fromEntries(
    Object.entries(errors)
      .filter(([, value]) => typeof value === 'string' || Array.isArray(value))
      .map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : value]),
  );
}

function parseRetryAfter(response: Response): number | undefined {
  const value = response.headers.get('Retry-After');
  if (!value) return undefined;
  const seconds = Number(value);
  return Number.isFinite(seconds) ? seconds : undefined;
}

function isOAuthBody(body: unknown): body is OAuthErrorBody {
  return typeof body === 'object' && body !== null && 'error' in body && !('code' in body);
}

export async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown = {};
  try {
    body = await response.json();
  } catch {
    // Non-JSON body (proxy error page, empty 502…): keep defaults.
  }
  const retryAfter = parseRetryAfter(response);
  if (isOAuthBody(body)) {
    return new ApiError(
      response.status,
      {code: body.error, message: body.error_description},
      {retryAfter, isOAuth: true},
    );
  }
  return new ApiError(response.status, body as Partial<ApiErrorBody>, {retryAfter});
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function hasErrorCode(error: unknown, ...codes: string[]): error is ApiError {
  return error instanceof ApiError && codes.includes(error.code);
}
