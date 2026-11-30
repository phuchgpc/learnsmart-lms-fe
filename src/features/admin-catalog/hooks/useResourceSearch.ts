import {useMemo} from 'react';
import type {SearchableItem, SearchSource} from '@astryxdesign/core/Typeahead';
import {useQueryClient} from '@tanstack/react-query';
import {catalogKeys} from '../api/queries';
import {resourcesApi} from '../api/resourcesApi';
import type {CatalogResource, ResourceListParams, UploadKind} from '../model/types';

export type ResourceOption = SearchableItem<CatalogResource>;

/** Matches shown at once in the picker (newest first). */
const PICKER_SIZE = 10;
const PICKER_STALE_MS = 30_000;

export const toResourceOption = (resource: CatalogResource): ResourceOption => ({
  id: resource.id,
  label: resource.original_name,
  auxiliaryData: resource,
});

/**
 * Library search for a picker: ready resources of one kind, by file name, newest first.
 * `excludeId` leaves out the file the lesson already shows.
 */
export function useResourceSearch(
  kind: UploadKind | null,
  excludeId?: string,
): SearchSource<ResourceOption> {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const find = async (search: string) => {
      if (!kind) return [];
      const params: ResourceListParams = {
        kind,
        status: 'ready',
        search: search.trim() || undefined,
        pageSize: PICKER_SIZE,
      };
      try {
        const page = await queryClient.fetchQuery({
          queryKey: catalogKeys.resources(params),
          queryFn: () => resourcesApi.list(params),
          staleTime: PICKER_STALE_MS,
        });
        return page.results.filter(resource => resource.id !== excludeId).map(toResourceOption);
      } catch {
        return [];
      }
    };
    return {search: find, bootstrap: () => find('')};
  }, [queryClient, kind, excludeId]);
}
