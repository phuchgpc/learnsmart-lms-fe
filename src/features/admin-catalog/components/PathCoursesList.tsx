import {useMemo} from 'react';
import {createReorderable} from '@astryxdesign/core';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {StackItem} from '@astryxdesign/core/Stack';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {BookOpen, PencilLine, X} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage} from '@/shared/components';
import type {PathCourse} from '../model/types';
import {CourseStatusBadge} from './CourseStatusBadge';

const copy = content.catalog.paths.detail;

export interface PathCoursesListProps {
  courses: readonly PathCourse[];
  /** Courses the user administers get a link to their editor. */
  canEdit: (courseId: string) => boolean;
  courseHref: (courseId: string) => string;
  onReorder: (courseId: string, to: number) => void;
  onRemove: (course: PathCourse) => void;
}

/** The path's courses in learning order (drag or keyboard to reorder). */
export function PathCoursesList({
  courses,
  canEdit,
  courseHref,
  onReorder,
  onRemove,
}: PathCoursesListProps) {
  const reorderable = useMemo(
    () => createReorderable({onReorder: ({key, to}) => onReorder(String(key), to)}),
    [onReorder],
  );

  return (
    <List
      hasDividers
      listStyle="decimal"
      reorderable={reorderable}
      header={<VisuallyHidden>{copy.coursesLabel}</VisuallyHidden>}
    >
      {courses.map(course => (
        <ListItem
          key={course.id}
          itemKey={course.id}
          startContent={
            <StackItem className="w-20 shrink-0">
              <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
            </StackItem>
          }
          label={course.title}
          description={course.status === 'draft' ? copy.draftNote : undefined}
          endContent={
            <HStack gap={2} vAlign="center">
              <CourseStatusBadge status={course.status} />
              <MoreMenu
                label={copy.courseActions(course.title)}
                alignment="end"
                items={[
                  ...(canEdit(course.id)
                    ? [
                        {
                          id: 'open',
                          label: copy.openCourse,
                          icon: <AppIcon icon={PencilLine} />,
                          href: courseHref(course.id),
                        },
                      ]
                    : []),
                  {
                    id: 'remove',
                    label: copy.removeCourse,
                    icon: <AppIcon icon={X} />,
                    variant: 'destructive' as const,
                    onClick: () => onRemove(course),
                  },
                ]}
              />
            </HStack>
          }
        />
      ))}
    </List>
  );
}
