import {useMemo} from 'react';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Lock} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, StatusIcon} from '@/shared/components';
import {lockedLessonIds} from '../model/access';
import type {CourseDetail, LessonSummary} from '../model/types';
import {LessonKindIcon} from './LessonKindIcon';

export interface CourseOutlineProps {
  course: CourseDetail;
  lessonHref: (lesson: LessonSummary) => string;
  /** Highlights the open lesson (lesson page table of contents). */
  currentLessonId?: string;
  density?: 'balanced' | 'compact';
  /**
   * Only lessons already completed (and the open one) are links; the rest are shown with a
   * lock. The lesson page does this in a course taken in order: learners may go back to what
   * they have done, but the way on is the "next" button, not the list.
   */
  isOnlyCompletedOpen?: boolean;
}

/**
 * Modules → lessons, each lesson a link with its kind and status. All modules start open. In a
 * course taken in order, lessons that are not open yet are not links and carry a lock.
 */
export function CourseOutline({
  course,
  lessonHref,
  currentLessonId,
  density = 'balanced',
  isOnlyCompletedOpen = false,
}: CourseOutlineProps) {
  const modules = [...course.modules].sort((a, b) => a.order - b.order);
  const locked = useMemo(() => lockedLessonIds(course), [course]);

  return (
    <CollapsibleGroup type="multiple" defaultValue={modules.map(module => module.id)} hasDividers>
      {modules.map(module => {
        const lessons = [...module.lessons].sort((a, b) => a.order - b.order);
        return (
          <Collapsible
            key={module.id}
            value={module.id}
            trigger={
              <Text type="large" weight="bold">
                {module.title}
              </Text>
            }
          >
            <List density={density}>
              {lessons.map(lesson => {
                const isCurrent = lesson.id === currentLessonId;
                // Where the learner may click: not locked by the course order and, on the lesson
                // page of a sequential course, only what is done (plus the lesson on screen).
                const canOpen =
                  !locked.has(lesson.id) &&
                  (!isOnlyCompletedOpen || isCurrent || lesson.status === 'completed');
                return (
                  <ListItem
                    key={lesson.id}
                    href={canOpen ? lessonHref(lesson) : undefined}
                    isSelected={isCurrent}
                    startContent={<LessonKindIcon kind={lesson.kind} />}
                    label={lesson.title}
                    endContent={
                      canOpen ? (
                        <StatusIcon status={lesson.status} />
                      ) : (
                        <AppIcon
                          icon={Lock}
                          size="sm"
                          color="secondary"
                          label={content.learner.course.lessonLocked}
                        />
                      )
                    }
                  />
                );
              })}
            </List>
          </Collapsible>
        );
      })}
    </CollapsibleGroup>
  );
}
