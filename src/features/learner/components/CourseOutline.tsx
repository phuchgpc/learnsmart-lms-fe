import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {StatusIcon} from '@/shared/components';
import {LESSON_KINDS} from '../config/lessonKinds';
import type {CourseDetail, LessonSummary} from '../model/types';
import {LessonKindIcon} from './LessonKindIcon';

export interface CourseOutlineProps {
  course: CourseDetail;
  lessonHref: (lesson: LessonSummary) => string;
  /** Highlights the open lesson (lesson page table of contents). */
  currentLessonId?: string;
  density?: 'balanced' | 'compact';
}

/** Modules → lessons, each lesson a link with its kind and status. All modules start open. */
export function CourseOutline({
  course,
  lessonHref,
  currentLessonId,
  density = 'balanced',
}: CourseOutlineProps) {
  const modules = [...course.modules].sort((a, b) => a.order - b.order);

  return (
    <CollapsibleGroup type="multiple" defaultValue={modules.map(module => module.id)} hasDividers>
      {modules.map(module => {
        const lessons = [...module.lessons].sort((a, b) => a.order - b.order);
        const done = lessons.filter(lesson => lesson.status === 'completed').length;
        return (
          <Collapsible
            key={module.id}
            value={module.id}
            trigger={
              <VStack gap={0.5}>
                <Text type="label" weight="bold">
                  {module.title}
                </Text>
                <Text type="supporting" color="secondary">
                  {content.learner.course.moduleProgress(done, lessons.length)}
                </Text>
              </VStack>
            }
          >
            <List density={density} edge="flush">
              {lessons.map(lesson => (
                <ListItem
                  key={lesson.id}
                  href={lessonHref(lesson)}
                  isSelected={lesson.id === currentLessonId}
                  startContent={<LessonKindIcon kind={lesson.kind} />}
                  label={lesson.title}
                  description={LESSON_KINDS[lesson.kind].label}
                  endContent={<StatusIcon status={lesson.status} />}
                />
              ))}
            </List>
          </Collapsible>
        );
      })}
    </CollapsibleGroup>
  );
}
