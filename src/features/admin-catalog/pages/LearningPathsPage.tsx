import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {Plus, Route} from 'lucide-react';
import {useNavigate} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, ErrorState, LoadingState, Page} from '@/shared/components';
import {ConfirmDialog, ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {useDeleteLearningPath, useLearningPaths} from '../api/queries';
import {LearningPathInfoDialog} from '../components/LearningPathInfoDialog';
import {LearningPathTable} from '../components/LearningPathTable';
import type {CatalogLearningPath} from '../model/types';

const FILTERS = ['q'] as const;
const copy = content.catalog.paths;

/**
 * Learning paths: ordered groups of courses shown on the learner dashboard (item 21). Each group
 * has its own; the group's course admin creates, edits and deletes them, with the group's courses.
 */
export default function LearningPathsPage() {
  const navigate = useNavigate();
  const notify = useNotify();
  const list = useListParams(FILTERS);
  const learningPaths = useLearningPaths({
    search: list.filters.q,
    page: list.page,
    pageSize: list.pageSize,
  });
  const createDialog = useDisclosure();
  const deletePath = useDeleteLearningPath();
  const [removing, setRemoving] = useState<CatalogLearningPath | null>(null);

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await deletePath.mutateAsync(removing.id);
      notify.success(copy.confirmRemove.done);
    } catch (error) {
      notify.error(error);
    } finally {
      setRemoving(null);
    }
  };

  const createButton = (
    <Button
      variant="primary"
      label={copy.create}
      icon={<AppIcon icon={Plus} />}
      onClick={createDialog.open}
    />
  );

  return (
    <Page title={copy.pageTitle} actions={createButton}>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
      </HStack>

      {learningPaths.isPending ? (
        <LoadingState />
      ) : learningPaths.error ? (
        <ErrorState error={learningPaths.error} onRetry={() => void learningPaths.refetch()} />
      ) : (
        <VStack gap={4}>
          <LearningPathTable
            paths={learningPaths.data.results}
            pathHref={paths.admin.learningPath}
            onRemove={setRemoving}
            emptyState={
              <ListEmpty
                icon={Route}
                isFiltered={Boolean(list.filters.q)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
                action={createButton}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={learningPaths.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <LearningPathInfoDialog
        isOpen={createDialog.isOpen}
        onOpenChange={createDialog.setIsOpen}
        onCreated={path => void navigate(paths.admin.learningPath(path.id))}
      />
      <ConfirmDialog
        isOpen={removing !== null}
        onOpenChange={isOpen => !isOpen && setRemoving(null)}
        title={removing ? copy.confirmRemove.title(removing.title) : ''}
        description={copy.confirmRemove.description}
        actionLabel={copy.confirmRemove.action}
        onConfirm={confirmRemove}
        isLoading={deletePath.isPending}
      />
    </Page>
  );
}
