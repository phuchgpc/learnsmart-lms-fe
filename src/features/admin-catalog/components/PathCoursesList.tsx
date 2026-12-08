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

const copy = content.catalog.paths.detail;

export interface PathCoursesListProps {
  courses: readonly PathCourse[];
  /** Link to the course editor, for those who edit course content; without it there is none. */
  courseHref?: (courseId: string) => string;
  /** Without `onReorder` / `onRemove` (the group admin only reads) the list is read-only. */
  onReorder?: (courseId: string, to: number) => void;
  onRemove?: (course: PathCourse) => void;
}

/** The path's courses in learning order (drag or keyboard to reorder). */
export function PathCoursesList({courses, courseHref, onReorder, onRemove}: PathCoursesListProps) {
  const reorderable = useMemo(
    () =>
      onReorder
        ? createReorderable({onReorder: ({key, to}) => onReorder(String(key), to)})
        : undefined,
    [onReorder],
  );

  return (
    <List
      hasDividers
      listStyle="decimal"
      reorderable={reorderable}
      header={<VisuallyHidden>{copy.coursesLabel}</VisuallyHidden>}
    >
      {courses.map(course => {
        const items = [
          ...(courseHref
            ? [
                {
                  id: 'open',
                  label: copy.openCourse,
                  icon: <AppIcon icon={PencilLine} />,
                  href: courseHref(course.id),
                },
              ]
            : []),
          ...(onRemove
            ? [
                {
                  id: 'remove',
                  label: copy.removeCourse,
                  icon: <AppIcon icon={X} />,
                  variant: 'destructive' as const,
                  onClick: () => onRemove(course),
                },
              ]
            : []),
        ];
        return (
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
                {items.length > 0 && (
                  <MoreMenu
                    label={copy.courseActions(course.title)}
                    alignment="end"
                    items={items}
                  />
                )}
              </HStack>
            }
          />
        );
      })}
    </List>
  );
}
