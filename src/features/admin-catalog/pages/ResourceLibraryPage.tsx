import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {Library, Upload} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, ErrorState, LoadingState, Page} from '@/shared/components';
import {ConfirmDialog, ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {useDeleteResource, useResources, useRetryResource} from '../api/queries';
import {ResourceDetailsDialog} from '../components/ResourceDetailsDialog';
import {ResourceTable} from '../components/ResourceTable';
import {ResourceUploadDialog} from '../components/ResourceUploadDialog';
import {ALL} from '../config/courseStatus';
import {
  RESOURCE_KIND_FILTER_OPTIONS,
  RESOURCE_STATUS_FILTER_OPTIONS,
  RESOURCE_USAGE_FILTER_OPTIONS,
} from '../config/resources';
import {
  RESOURCE_STATUSES,
  RESOURCE_USAGES,
  UPLOAD_KINDS,
  type CatalogResource,
} from '../model/types';

const FILTERS = ['q', 'kind', 'status', 'usage'] as const;
const copy = content.catalog.resources;

/** The URL value if it is one of `allowed`. */
const pick = <T extends string>(allowed: readonly T[], value: string | undefined) =>
  (allowed as readonly string[]).includes(value ?? '') ? (value as T) : undefined;

/**
 * Resource library (item 22, SAD 5.7): every video and SCORM package course admins uploaded —
 * find one, watch it, see where it is used, upload ahead, delete what nothing uses.
 */
export default function ResourceLibraryPage() {
  const notify = useNotify();
  const list = useListParams(FILTERS);
  const kind = pick(UPLOAD_KINDS, list.filters.kind);
  const status = pick(RESOURCE_STATUSES, list.filters.status);
  const usage = pick(RESOURCE_USAGES, list.filters.usage);
  const resources = useResources({
    search: list.filters.q,
    kind,
    status,
    usage,
    page: list.page,
    pageSize: list.pageSize,
  });

  const uploadDialog = useDisclosure();
  // The open resource follows the list (it polls while encoding), else keeps its last state.
  const [opened, setOpened] = useState<CatalogResource | null>(null);
  const shown = opened && (resources.data?.results.find(r => r.id === opened.id) ?? opened);
  const [removing, setRemoving] = useState<CatalogResource | null>(null);
  const retry = useRetryResource();
  const remove = useDeleteResource();

  const retryVideo = (resource: CatalogResource) =>
    retry.mutate(resource.id, {
      onSuccess: () => notify.success(copy.retried),
      onError: notify.error,
    });

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync({kind: removing.kind, id: removing.id});
      notify.success(copy.confirmRemove.done);
      if (opened?.id === removing.id) setOpened(null);
    } catch (error) {
      notify.error(error);
    } finally {
      setRemoving(null);
    }
  };

  const setFilter = (key: (typeof FILTERS)[number], value: string | null) =>
    list.setFilter(key, value === ALL ? undefined : (value ?? undefined));

  return (
    <Page
      title={copy.pageTitle}
      description={copy.description}
      actions={
        <Button
          variant="primary"
          label={copy.upload}
          icon={<AppIcon icon={Upload} />}
          onClick={uploadDialog.open}
        />
      }
    >
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.kindLabel}
          isLabelHidden
          options={RESOURCE_KIND_FILTER_OPTIONS}
          value={kind ?? ALL}
          onChange={value => setFilter('kind', value)}
          width={180}
        />
        <Selector
          label={copy.statusLabel}
          isLabelHidden
          options={RESOURCE_STATUS_FILTER_OPTIONS}
          value={status ?? ALL}
          onChange={value => setFilter('status', value)}
          width={180}
        />
        <Selector
          label={copy.usageLabel}
          isLabelHidden
          options={RESOURCE_USAGE_FILTER_OPTIONS}
          value={usage ?? ALL}
          onChange={value => setFilter('usage', value)}
          width={220}
        />
      </HStack>

      {resources.isPending ? (
        <LoadingState />
      ) : resources.error ? (
        <ErrorState error={resources.error} onRetry={() => void resources.refetch()} />
      ) : (
        <VStack gap={4}>
          <ResourceTable
            resources={resources.data.results}
            onOpen={setOpened}
            onRetry={retryVideo}
            onRemove={setRemoving}
            emptyState={
              <ListEmpty
                icon={Library}
                isFiltered={Boolean(list.filters.q || kind || status || usage)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
                action={
                  <Button
                    variant="primary"
                    label={copy.upload}
                    icon={<AppIcon icon={Upload} />}
                    onClick={uploadDialog.open}
                  />
                }
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={resources.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <ResourceUploadDialog isOpen={uploadDialog.isOpen} onOpenChange={uploadDialog.setIsOpen} />
      <ResourceDetailsDialog
        resource={shown}
        onClose={() => setOpened(null)}
        courseHref={paths.admin.course}
        onRetry={retryVideo}
        onRemove={setRemoving}
        isRetrying={retry.isPending}
      />
      <ConfirmDialog
        isOpen={removing !== null}
        onOpenChange={isOpen => !isOpen && setRemoving(null)}
        title={removing ? copy.confirmRemove.title(removing.original_name) : ''}
        description={copy.confirmRemove.description}
        actionLabel={copy.confirmRemove.action}
        onConfirm={confirmRemove}
        isLoading={remove.isPending}
      />
    </Page>
  );
}
