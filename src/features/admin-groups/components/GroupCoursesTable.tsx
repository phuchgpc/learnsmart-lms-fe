import type {ReactNode} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {StackItem} from '@astryxdesign/core/Stack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, FlagTriangleRight, ListOrdered, SlidersHorizontal, Tag} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {AppIcon, CoverImage} from '@/shared/components';
import type {GroupCourse} from '../model/types';

export interface GroupCoursesTableProps {
  courses: GroupCourse[];
  /** Tags a course with topics; without it the topics are read-only. */
  onEditTopics?: (course: GroupCourse) => void;
  /** Opens a course's settings (required, in order); without it they are read-only. With neither handler there is no actions column. */
  onEditSettings?: (course: GroupCourse) => void;
  /** The course's progress report; without it the title is plain text. */
  reportHref?: (courseId: string) => string;
  emptyState: ReactNode;
}

const copy = content.admin.courses;

/** Courses assigned to the group, with their topics. */
export function GroupCoursesTable({
  courses,
  onEditTopics,
  onEditSettings,
  reportHref,
  emptyState,
}: GroupCoursesTableProps) {
  const columns: TableColumn<GroupCourse>[] = [
    {
      key: 'course',
      header: copy.columns.course,
      width: proportional(3, {minWidth: 280}),
      renderCell: course => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-20 shrink-0">
            <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <VStack gap={0.5}>
            {reportHref ? (
              <Link href={reportHref(course.id)} weight="medium" color="primary" hasUnderline>
                {course.title}
              </Link>
            ) : (
              <Text weight="medium">{course.title}</Text>
            )}
            <Text type="supporting" color="secondary" maxLines={1}>
              {course.description}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'topics',
      header: copy.columns.topics,
      width: proportional(2, {minWidth: 180}),
      renderCell: course =>
        course.topics.length ? (
          <HStack gap={1} wrap="wrap">
            {course.topics.map(topic => (
              <Badge key={topic.id} variant="neutral" label={topic.name} />
            ))}
          </HStack>
        ) : (
          <Text color="secondary">{copy.noTopics}</Text>
        ),
    },
    {
      key: 'settings',
      header: copy.columns.settings,
      width: proportional(1.5, {minWidth: 150}),
      renderCell: course => (
        <VStack gap={1} hAlign="start">
          <Badge
            variant={course.is_required ? 'brand' : 'neutral-soft'}
            icon={course.is_required ? <AppIcon icon={FlagTriangleRight} size="xsm" /> : undefined}
            label={course.is_required ? copy.flags.required : copy.flags.optional}
          />
          <Badge
            variant={course.is_sequential ? 'neutral' : 'neutral-soft'}
            icon={course.is_sequential ? <AppIcon icon={ListOrdered} size="xsm" /> : undefined}
            label={course.is_sequential ? copy.flags.sequential : copy.flags.free}
          />
        </VStack>
      ),
    },
    {
      key: 'assigned_at',
      header: copy.columns.assignedAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: course => <Text>{formatDate(course.assigned_at)}</Text>,
    },
    ...(onEditTopics || onEditSettings
      ? [
          {
            key: 'actions',
            header: <VisuallyHidden>{copy.columns.actions}</VisuallyHidden>,
            width: pixel(onEditTopics && onEditSettings ? 260 : 140),
            align: 'end' as const,
            renderCell: (course: GroupCourse) => (
              <HStack gap={1} hAlign="end">
                {onEditSettings && (
                  <Button
                    variant="ghost"
                    size="sm"
                    label={copy.editSettings}
                    tooltip={copy.editSettingsFor(course.title)}
                    icon={<AppIcon icon={SlidersHorizontal} />}
                    onClick={() => onEditSettings(course)}
                  />
                )}
                {onEditTopics && (
                  <Button
                    variant="ghost"
                    size="sm"
                    label={copy.editTopics}
                    tooltip={copy.editTopicsFor(course.title)}
                    icon={<AppIcon icon={Tag} />}
                    onClick={() => onEditTopics(course)}
                  />
                )}
              </HStack>
            ),
          },
        ]
      : []),
  ];

  return <Table data={courses} columns={columns} idKey="id" hasHover emptyState={emptyState} />;
}
