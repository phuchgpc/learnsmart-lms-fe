import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, Plus} from 'lucide-react';
import {useNavigate} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon, ErrorState, LoadingState, Page} from '@/shared/components';
import {ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useCatalogCourses} from '../api/queries';
import {CourseInfoDialog} from '../components/CourseInfoDialog';
import {CourseTable} from '../components/CourseTable';
import {ALL, COURSE_STATUS_FILTER_OPTIONS} from '../config/courseStatus';
import {useRemoveCourse} from '../hooks/useRemoveCourse';
import {COURSE_STATUSES, type CourseStatus} from '../model/types';

const FILTERS = ['q', 'status'] as const;
const copy = content.catalog;

const toStatus = (value: string | undefined): CourseStatus | undefined =>
  (COURSE_STATUSES as readonly string[]).includes(value ?? '')
    ? (value as CourseStatus)
    : undefined;

/** Course admins: the courses they teach. Master admins: every course (item 21, SAD 5.7). */
export default function CoursesPage() {
  const navigate = useNavigate();
  const list = useListParams(FILTERS);
  const status = toStatus(list.filters.status);
  const courses = useCatalogCourses({
    search: list.filters.q,
    status,
    page: list.page,
    pageSize: list.pageSize,
  });
  const createDialog = useDisclosure();
  const remove = useRemoveCourse();

  return (
    <Page
      title={copy.courses.pageTitle}
      description={copy.courses.description}
      actions={
        <Button
          variant="primary"
          label={copy.courses.create}
          icon={<AppIcon icon={Plus} />}
          onClick={createDialog.open}
        />
      }
    >
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.courses.searchLabel}
          placeholder={copy.courses.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.statusLabel}
          isLabelHidden
          options={COURSE_STATUS_FILTER_OPTIONS}
          value={status ?? ALL}
          onChange={value =>
            list.setFilter('status', value === ALL ? undefined : (value ?? undefined))
          }
          width={200}
        />
      </HStack>

      {courses.isPending ? (
        <LoadingState />
      ) : courses.error ? (
        <ErrorState error={courses.error} onRetry={() => void courses.refetch()} />
      ) : (
        <VStack gap={4}>
          <CourseTable
            courses={courses.data.results}
            courseHref={paths.admin.course}
            onRemove={remove.request}
            emptyState={
              <ListEmpty
                icon={BookOpen}
                isFiltered={Boolean(list.filters.q || status)}
                empty={copy.courses.empty}
                noResults={copy.courses.noResults}
                onClear={list.clearFilters}
                action={
                  <Button
                    variant="primary"
                    label={copy.courses.create}
                    icon={<AppIcon icon={Plus} />}
                    onClick={createDialog.open}
                  />
                }
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={courses.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}

      <CourseInfoDialog
        isOpen={createDialog.isOpen}
        onOpenChange={createDialog.setIsOpen}
        onCreated={course => void navigate(paths.admin.course(course.id))}
      />
      {remove.dialog}
    </Page>
  );
}
