import {Badge} from '@astryxdesign/core/Badge';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {VStack} from '@astryxdesign/core/VStack';
import {Lock} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, StatusIcon} from '@/shared/components';
import {LESSON_KINDS} from '../config/lessonKinds';
import {moduleCounts} from '../model/progress';
import type {CourseDetail, LessonSummary} from '../model/types';
import {LessonKindIcon} from './LessonKindIcon';

export interface CourseOutlineProps {
  course: CourseDetail;
  lessonHref: (lesson: LessonSummary) => string;
  /** Highlights the open lesson (lesson page table of contents). */
  currentLessonId?: string;
  density?: 'balanced' | 'compact';
}

/**
 * Modules → lessons, each lesson a link with its kind and status; optional lessons carry a
 * badge, locked ones (sequential group) are not links. All modules start open.
 */
export function CourseOutline({
  course,
  lessonHref,
  currentLessonId,
  density = 'balanced',
}: CourseOutlineProps) {
  const copy = content.learner.course;
  const modules = [...course.modules].sort((a, b) => a.order - b.order);

  return (
    <CollapsibleGroup type="multiple" defaultValue={modules.map(module => module.id)} hasDividers>
      {modules.map(module => {
        const lessons = [...module.lessons].sort((a, b) => a.order - b.order);
        const {required, requiredDone, optional} = moduleCounts(lessons);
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
                  {content.learner.course.moduleProgress(requiredDone, required, optional)}
                </Text>
              </VStack>
            }
          >
            <List density={density} edge="flush">
              {lessons.map(lesson => (
                <ListItem
                  key={lesson.id}
                  href={lesson.is_locked ? undefined : lessonHref(lesson)}
                  isDisabled={lesson.is_locked}
                  isSelected={lesson.id === currentLessonId}
                  startContent={<LessonKindIcon kind={lesson.kind} />}
                  label={lesson.is_locked ? copy.lockedLabel(lesson.title) : lesson.title}
                  description={LESSON_KINDS[lesson.kind].label}
                  endContent={
                    <HStack gap={2} vAlign="center">
                      {lesson.is_optional && <Badge variant="neutral" label={copy.optionalBadge} />}
                      {lesson.is_locked ? (
                        <Tooltip content={copy.lockedHint}>
                          <span>
                            <AppIcon
                              icon={Lock}
                              size="sm"
                              color="secondary"
                              label={copy.lockedHint}
                            />
                          </span>
                        </Tooltip>
                      ) : (
                        <StatusIcon status={lesson.status} />
                      )}
                    </HStack>
                  }
                />
              ))}
            </List>
          </Collapsible>
        );
      })}
    </CollapsibleGroup>
  );
}
