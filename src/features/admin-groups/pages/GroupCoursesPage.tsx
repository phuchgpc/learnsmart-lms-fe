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
import {CourseSettingsDialog} from '../components/CourseSettingsDialog';
import {CourseTopicsDialog} from '../components/CourseTopicsDialog';
import {GroupCoursesTable} from '../components/GroupCoursesTable';
import {TopicsDialog} from '../components/TopicsDialog';
import {useCurrentGroup} from '../hooks/useCurrentGroup';
import type {GroupCourse} from '../model/types';

const FILTERS = ['q', 'topic'] as const;
const ALL = 'all';

/**
 * Courses given to the group (by the master admin), how the group takes them and the topics
 * that label them. The group's course admin sets the last two; group admins only look.
 */
export default function GroupCoursesPage() {
  const group = useCurrentGroup();
  const {can} = usePermissions();
  const canManageTopics = can('topics.manage');
  const canEditSettings = can('courses.settings');
  const copy = content.admin.courses;
  usePageTitle(`${copy.pageTitle} · ${group.name}`);
  const headingId = useId();

  const list = useListParams(FILTERS);
  const topicsQuery = useTopics(group.id, {pageSize: MAX_PAGE_SIZE});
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
  const [editingSettings, setEditingSettings] = useState<GroupCourse | null>(null);

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={courses.data && copy.count(courses.data.count)}
        action={
          canManageTopics && (
            <Button
              variant="secondary"
              label={copy.manageTopics}
              icon={<AppIcon icon={Tags} />}
              onClick={topicsDialog.open}
            />
          )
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
              can('dashboard.view') ? id => paths.admin.groupCourseReport(group.id, id) : undefined
            }
            onEditTopics={canManageTopics ? setEditing : undefined}
            onEditSettings={canEditSettings ? setEditingSettings : undefined}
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

      {canEditSettings && (
        <CourseSettingsDialog
          groupId={group.id}
          groupName={group.name}
          course={editingSettings}
          onClose={() => setEditingSettings(null)}
        />
      )}

      {canManageTopics && (
        <>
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
        </>
      )}
    </VStack>
  );
}
