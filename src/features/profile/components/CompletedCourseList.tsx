import {Button} from '@astryxdesign/core/Button';
import {Item} from '@astryxdesign/core/Item';
import {List} from '@astryxdesign/core/List';
import {StackItem} from '@astryxdesign/core/Stack';
import {BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import type {CourseSummary} from '@/features/learner';
import {CoverImage} from '@/shared/components';

export interface CompletedCourseListProps {
  courses: readonly CourseSummary[];
  courseHref: (courseId: string) => string;
}

/** Courses the learner has finished: cover, title, a link back to the course. */
export function CompletedCourseList({courses, courseHref}: CompletedCourseListProps) {
  const copy = content.profile.completed;
  return (
    <List hasDividers aria-label={copy.listLabel}>
      {courses.map(course => (
        <Item
          key={course.id}
          as="li"
          startContent={
            <StackItem className="w-24 shrink-0">
              <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
            </StackItem>
          }
          label={course.title}
          endContent={
            <Button
              variant="ghost"
              label={copy.openCourse}
              aria-label={copy.openCourseFor(course.title)}
              href={courseHref(course.id)}
            />
          }
        />
      ))}
    </List>
  );
}
