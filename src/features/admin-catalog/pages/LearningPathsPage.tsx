import {useId, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {Plus, Route} from 'lucide-react';
import {useNavigate} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {AppIcon, ErrorState, LoadingState, SectionHeader} from '@/shared/components';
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
 * The group's learning paths (a tab of the group's area): ordered groups of the group's courses
 * shown on its learners' dashboard. The group admin and course staff create, edit and delete them.
 */
export default function LearningPathsPage() {
  const group = useCurrentGroup();
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();
  const navigate = useNavigate();
  const notify = useNotify();
  const list = useListParams(FILTERS);
  const learningPaths = useLearningPaths(group.id, {
    search: list.filters.q,
    page: list.page,
    pageSize: list.pageSize,
  });
  const createDialog = useDisclosure();
  const deletePath = useDeleteLearningPath(group.id);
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
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={learningPaths.data && copy.count(learningPaths.data.count)}
        action={group.is_course_admin ? createButton : undefined}
      />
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
            pathHref={pathId => paths.admin.groupLearningPath(group.id, pathId)}
            onRemove={group.is_course_admin ? setRemoving : undefined}
            emptyState={
              <ListEmpty
                icon={Route}
                isFiltered={Boolean(list.filters.q)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
                action={group.is_course_admin ? createButton : undefined}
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
        groupId={group.id}
        isOpen={createDialog.isOpen}
        onOpenChange={createDialog.setIsOpen}
        onCreated={path => void navigate(paths.admin.groupLearningPath(group.id, path.id))}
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
    </VStack>
  );
}
