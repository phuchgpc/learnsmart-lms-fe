import {useId, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, Tags} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {usePermissions} from '@/features/auth';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {AppIcon, ErrorState, LoadingState, SectionHeader} from '@/shared/components';
import {ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useListParams} from '@/shared/hooks/useListParams';
import {useGroupCourses, useTopics} from '../api/queries';
import {CourseTopicsDialog} from '../components/CourseTopicsDialog';
import {GroupCoursesTable} from '../components/GroupCoursesTable';
import {TopicsDialog} from '../components/TopicsDialog';
import {useCurrentGroup} from '../hooks/useCurrentGroup';
import type {GroupCourse} from '../model/types';

const FILTERS = ['q', 'topic'] as const;
const ALL = 'all';

/** Courses assigned to the group (by the super admin) and the topics that label them. */
export default function GroupCoursesPage() {
  const group = useCurrentGroup();
  const {can} = usePermissions();
  const copy = content.admin.courses;
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();

  const list = useListParams(FILTERS);
  // Topics belong to the group admin: course staff see the courses without them.
  const canEditTopics = group.is_admin && can('topics.manage');
  const topicsQuery = useTopics(group.id, {pageSize: MAX_PAGE_SIZE}, canEditTopics);
  const topics = topicsQuery.data?.results ?? [];
  const topic = topics.some(t => t.id === list.filters.topic) ? list.filters.topic : undefined;

  const courses = useGroupCourses(group.id, {
    search: list.filters.q,
    topic,
    page: list.page,
    pageSize: list.pageSize,
  });

  const topicsDialog = useDisclosure();
  const [editing, setEditing] = useState<GroupCourse | null>(null);

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={courses.data && copy.count(courses.data.count)}
        action={
          canEditTopics ? (
            <Button
              variant="secondary"
              label={copy.manageTopics}
              icon={<AppIcon icon={Tags} />}
              onClick={topicsDialog.open}
            />
          ) : undefined
        }
      />

      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        {canEditTopics && (
          <Selector
            label={copy.topicFilterLabel}
            isLabelHidden
            options={[
              {value: ALL, label: copy.allTopics},
              ...topics.map(t => ({value: t.id, label: t.name})),
            ]}
            value={topic ?? ALL}
            onChange={value =>
              list.setFilter('topic', value === ALL ? undefined : (value ?? undefined))
            }
            width={220}
            isLoading={topicsQuery.isPending}
          />
        )}
      </HStack>

      {courses.isPending ? (
        <LoadingState />
      ) : courses.error ? (
        <ErrorState error={courses.error} onRetry={() => void courses.refetch()} />
      ) : (
        <VStack gap={4}>
          <GroupCoursesTable
            courses={courses.data.results}
            reportHref={
              can('courses.manage') ? id => paths.admin.groupCourseReport(group.id, id) : undefined
            }
            settingsHref={
              can('courses.manage')
                ? id => paths.admin.groupCourseSettings(group.id, id)
                : undefined
            }
            onEditTopics={canEditTopics ? setEditing : undefined}
            emptyState={
              <ListEmpty
                icon={BookOpen}
                isFiltered={Boolean(list.filters.q || topic)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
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

      <TopicsDialog
        groupId={group.id}
        topics={topics}
        isOpen={topicsDialog.isOpen}
        onOpenChange={topicsDialog.setIsOpen}
      />
      <CourseTopicsDialog
        groupId={group.id}
        course={editing}
        topics={topics}
        onClose={() => setEditing(null)}
      />
    </VStack>
  );
}
