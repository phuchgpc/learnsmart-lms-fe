import {useCallback, useMemo} from 'react';
import {useSearchParams} from 'react-router';
import {DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, type PageParams} from '@/lib/api/pagination';

function toPositiveInt(value: string | null, fallback: number, max = Infinity): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

/**
 * Pagination state kept in the URL (?page=&page_size=) so lists are shareable
 * and survive reloads / back navigation.
 */
export function usePageParams(defaultPageSize = DEFAULT_PAGE_SIZE) {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo<PageParams>(
    () => ({
      page: toPositiveInt(searchParams.get('page'), 1),
      pageSize: toPositiveInt(searchParams.get('page_size'), defaultPageSize, MAX_PAGE_SIZE),
    }),
    [searchParams, defaultPageSize],
  );

  const setPage = useCallback(
    (page: number) =>
      setSearchParams(current => {
        const next = new URLSearchParams(current);
        if (page <= 1) next.delete('page');
        else next.set('page', String(page));
        return next;
      }),
    [setSearchParams],
  );

  const setPageSize = useCallback(
    (pageSize: number) =>
      setSearchParams(current => {
        const next = new URLSearchParams(current);
        next.set('page_size', String(pageSize));
        next.delete('page');
        return next;
      }),
    [setSearchParams],
  );

  return {...params, setPage, setPageSize};
}
