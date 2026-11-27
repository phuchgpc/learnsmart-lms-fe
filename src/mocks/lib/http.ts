import {HttpResponse} from 'msw';
import {env} from '@/config/env';

/** Response helpers that follow the backend contract (integration doc §1). */

export const apiPath = (path: string) => `${env.apiBaseUrl}${path}`;
export const oauthPath = (path: string) => `${env.oauthBaseUrl}${path}`;

type FieldErrors = Record<string, string[]>;

export function apiError(
  status: number,
  code: string,
  message: string,
  errors: FieldErrors | Record<string, unknown> | null = null,
  retryAfter?: number,
) {
  return HttpResponse.json(
    {code, message, errors, request_id: crypto.randomUUID().slice(0, 12)},
    {status, headers: retryAfter ? {'Retry-After': String(retryAfter)} : undefined},
  );
}

export function validationError(errors: FieldErrors) {
  return apiError(400, 'validation_error', 'Dữ liệu không hợp lệ.', errors);
}

export function throttled(retryAfter: number) {
  return apiError(
    429,
    'throttled',
    'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
    null,
    retryAfter,
  );
}

export const notAuthenticated = () =>
  apiError(401, 'not_authenticated', 'Bạn chưa đăng nhập hoặc phiên đã hết hạn.');

export const permissionDenied = (message = 'Bạn không có quyền thực hiện thao tác này.') =>
  apiError(403, 'permission_denied', message);

export const noContent = () => new HttpResponse(null, {status: 204});

export async function readJson<T extends object>(request: Request): Promise<Partial<T>> {
  try {
    return ((await request.json()) as Partial<T>) ?? {};
  } catch {
    return {};
  }
}

export function queryParams(request: Request): URLSearchParams {
  return new URL(request.url).searchParams;
}

/** DRF page-number pagination: ?page=&page_size= (default 20, max 100). */
export function paginate<T>(request: Request, items: T[]) {
  const url = new URL(request.url);
  const pageSize = Math.min(
    Math.max(Number.parseInt(url.searchParams.get('page_size') ?? '', 10) || 20, 1),
    100,
  );
  const page = Math.max(Number.parseInt(url.searchParams.get('page') ?? '', 10) || 1, 1);
  const pages = Math.max(Math.ceil(items.length / pageSize), 1);
  if (page > pages) return apiError(404, 'not_found', 'Trang không hợp lệ.');

  const link = (target: number) => {
    const next = new URL(url);
    next.searchParams.set('page', String(target));
    return next.toString();
  };

  return HttpResponse.json({
    count: items.length,
    next: page < pages ? link(page + 1) : null,
    previous: page > 1 ? link(page - 1) : null,
    results: items.slice((page - 1) * pageSize, page * pageSize),
  });
}

/** Accent- and case-insensitive text match (Vietnamese search). */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function matches(search: string | null, ...fields: string[]): boolean {
  if (!search) return true;
  const needle = fold(search.trim());
  return fields.some(field => fold(field).includes(needle));
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const nowIso = () => new Date().toISOString();
