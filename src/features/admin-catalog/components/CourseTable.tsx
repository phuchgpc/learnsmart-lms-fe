import type {ReactNode} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {StackItem} from '@astryxdesign/core/Stack';
import {pixel, proportional, Table, type TableColumn} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, PencilLine, Trash2} from 'lucide-react';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {AppIcon, CoverImage} from '@/shared/components';
import type {CatalogCourseSummary} from '../model/types';
import {CourseStatusBadge} from './CourseStatusBadge';

export interface CourseTableProps {
  courses: CatalogCourseSummary[];
  courseHref: (courseId: string) => string;
  onRemove: (course: CatalogCourseSummary) => void;
  emptyState: ReactNode;
}

const copy = content.catalog;

/** Courses the user manages: status, size, who teaches it, where it is used. */
export function CourseTable({courses, courseHref, onRemove, emptyState}: CourseTableProps) {
  const columns: TableColumn<CatalogCourseSummary>[] = [
    {
      key: 'course',
      header: copy.courses.columns.course,
      width: proportional(3, {minWidth: 300}),
      renderCell: course => (
        <HStack gap={3} vAlign="center">
          <StackItem className="w-20 shrink-0">
            <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <VStack gap={0.5}>
            <Link href={courseHref(course.id)} weight="medium" color="primary" hasUnderline>
              {course.title}
            </Link>
            <Text type="supporting" color="secondary" maxLines={1}>
              {course.description}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: 'status',
      header: copy.courses.columns.status,
      width: proportional(1, {minWidth: 150}),
      renderCell: course => <CourseStatusBadge status={course.status} />,
    },
    {
      key: 'content',
      header: copy.courses.columns.content,
      width: proportional(1, {minWidth: 150}),
      renderCell: course => (
        <VStack gap={0.5}>
          <Text>{copy.counts.lessons(course.lesson_count)}</Text>
          <Text type="supporting" color="secondary">
            {copy.counts.modules(course.module_count)}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'groups',
      header: copy.courses.columns.groups,
      width: proportional(1, {minWidth: 160}),
      renderCell: course => (
        <Text color={course.group_count ? 'primary' : 'secondary'}>
          {copy.counts.groups(course.group_count)}
        </Text>
      ),
    },
    {
      key: 'admins',
      header: copy.courses.columns.admins,
      width: proportional(1, {minWidth: 180}),
      renderCell: course =>
        course.admins.length ? (
          <Text>{course.admins.map(admin => admin.full_name).join(', ')}</Text>
        ) : (
          <Text color="secondary">{copy.noAdmins}</Text>
        ),
    },
    {
      key: 'updated_at',
      header: copy.courses.columns.updatedAt,
      width: proportional(1, {minWidth: 120}),
      renderCell: course => <Text>{formatDate(course.updated_at)}</Text>,
    },
    {
      key: 'actions',
      header: <VisuallyHidden>{copy.courses.columns.actions}</VisuallyHidden>,
      width: pixel(64),
      align: 'end',
      renderCell: course => (
        <MoreMenu
          label={copy.courses.rowActions(course.title)}
          alignment="end"
          items={[
            {
              id: 'edit',
              label: copy.courseActions.edit,
              icon: <AppIcon icon={PencilLine} />,
              href: courseHref(course.id),
            },
            {
              id: 'remove',
              label: copy.courseActions.remove,
              icon: <AppIcon icon={Trash2} />,
              variant: 'destructive',
              isDisabled: course.group_count > 0,
              description:
                course.group_count > 0
                  ? copy.courseActions.removeBlocked(course.group_count)
                  : undefined,
              onClick: () => onRemove(course),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <Table
      data={courses}
      columns={columns}
      idKey="id"
      hasHover
      rowCount={courses.length}
      emptyState={emptyState}
    />
  );
}
