/** Pagination contract (integration doc §1): ?page=&page_size= — default 20, max 100. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PageParams {
  page?: number;
  pageSize?: number;
}

/** DRF page-number envelope returned by every list endpoint. */
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function toPageQuery({page, pageSize}: PageParams = {}): {
  page?: number;
  page_size?: number;
} {
  return {
    page: page && page > 1 ? page : undefined,
    page_size: pageSize ? Math.min(pageSize, MAX_PAGE_SIZE) : undefined,
  };
}
