import {useCallback, useMemo} from 'react';
import {useSearchParams} from 'react-router';
import {DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE} from '@/lib/api/pagination';

function toPositiveInt(value: string | null, fallback: number, max = Infinity): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

/**
 * List state kept in the URL (?page=&page_size=&<filter>=), so a filtered list is shareable
 * and survives reloads and back navigation. Changing a filter returns to page 1.
 */
export function useListParams<Filter extends string>(
  filterKeys: readonly Filter[],
  defaultPageSize = DEFAULT_PAGE_SIZE,
) {
  const [searchParams, setSearchParams] = useSearchParams();

  const state = useMemo(() => {
    const filters = Object.fromEntries(
      filterKeys.map(key => [key, searchParams.get(key) ?? undefined]),
    ) as Record<Filter, string | undefined>;
    return {
      page: toPositiveInt(searchParams.get('page'), 1),
      pageSize: toPositiveInt(searchParams.get('page_size'), defaultPageSize, MAX_PAGE_SIZE),
      filters,
      hasFilters: filterKeys.some(key => searchParams.has(key)),
    };
    // filterKeys is a constant list per call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, defaultPageSize]);

  const update = useCallback(
    (changes: Record<string, string | number | undefined>) =>
      setSearchParams(
        current => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === '' || (key === 'page' && value === 1)) {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          }
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        {replace: true},
      ),
    [setSearchParams],
  );

  const setPage = useCallback((page: number) => update({page}), [update]);
  const setFilter = useCallback(
    (key: Filter, value: string | undefined) => update({[key]: value}),
    [update],
  );
  const clearFilters = useCallback(
    () => update(Object.fromEntries(filterKeys.map(key => [key, undefined]))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update],
  );

  return {...state, setPage, setFilter, clearFilters};
}
