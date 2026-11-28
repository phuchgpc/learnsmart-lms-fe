import {useId, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {FolderOpen, Upload} from 'lucide-react';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {AppIcon, ErrorState, LoadingState, SectionHeader} from '@/shared/components';
import {ConfirmDialog, ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {useDeleteLibraryFile, useDownloadLibraryFile, useLibrary} from '../api/queries';
import {LibraryTable} from '../components/LibraryTable';
import {UploadFileDialog} from '../components/UploadFileDialog';
import {ALL_TYPES, FILE_TYPES, TYPE_FILTER_OPTIONS} from '../config/fileTypes';
import type {LibraryFile, LibraryFileType} from '../model/types';

const FILTERS = ['q', 'type'] as const;

/** Group library: shared documents — search, filter by type, upload, download, delete. */
export default function GroupLibraryPage() {
  const group = useCurrentGroup();
  const copy = content.admin.library;
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();
  const notify = useNotify();

  const list = useListParams(FILTERS);
  const type = FILE_TYPES.includes(list.filters.type as LibraryFileType)
    ? (list.filters.type as LibraryFileType)
    : undefined;
  const files = useLibrary(group.id, {
    search: list.filters.q,
    type,
    page: list.page,
    pageSize: list.pageSize,
  });

  const uploadDialog = useDisclosure();
  const [deleting, setDeleting] = useState<LibraryFile | null>(null);
  const download = useDownloadLibraryFile(group.id);
  const remove = useDeleteLibraryFile(group.id);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      notify.success(copy.confirmRemove.success);
    } catch (error) {
      notify.error(error);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={files.data && copy.count(files.data.count)}
        action={
          <Button
            variant="primary"
            label={copy.upload.open}
            icon={<AppIcon icon={Upload} />}
            onClick={uploadDialog.open}
          />
        }
      />

      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.typeLabel}
          isLabelHidden
          options={TYPE_FILTER_OPTIONS}
          value={type ?? ALL_TYPES}
          onChange={value =>
            list.setFilter('type', value === ALL_TYPES ? undefined : (value ?? undefined))
          }
          width={200}
        />
      </HStack>

      {files.isPending ? (
        <LoadingState />
      ) : files.error ? (
        <ErrorState error={files.error} onRetry={() => void files.refetch()} />
      ) : (
        <VStack gap={4}>
          <LibraryTable
            files={files.data.results}
            onDownload={file =>
              download
                .mutateAsync({fileId: file.id, filename: file.original_name})
                .catch(notify.error)
            }
            onDelete={setDeleting}
            emptyState={
              <ListEmpty
                icon={FolderOpen}
                isFiltered={Boolean(list.filters.q || type)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={files.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <UploadFileDialog
        groupId={group.id}
        isOpen={uploadDialog.isOpen}
        onOpenChange={uploadDialog.setIsOpen}
      />
      <ConfirmDialog
        isOpen={deleting !== null}
        onOpenChange={isOpen => !isOpen && setDeleting(null)}
        title={deleting ? copy.confirmRemove.title(deleting.original_name) : ''}
        description={copy.confirmRemove.description}
        actionLabel={copy.confirmRemove.action}
        onConfirm={confirmDelete}
        isLoading={remove.isPending}
      />
    </VStack>
  );
}
