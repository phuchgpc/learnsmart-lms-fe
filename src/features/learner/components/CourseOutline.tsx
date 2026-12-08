import {Badge} from '@astryxdesign/core/Badge';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {VStack} from '@astryxdesign/core/VStack';
import {Lock} from 'lucide-react';
import {useNavigate} from 'react-router';
import {content} from '@/content/vi';
import {AppIcon, StatusIcon} from '@/shared/components';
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
 * Modules → lessons, each lesson a link with its kind icon and status; optional lessons carry a
 * badge, locked ones (sequential group) are not links. All modules start open.
 */
export function CourseOutline({
  course,
  lessonHref,
  currentLessonId,
  density = 'balanced',
}: CourseOutlineProps) {
  const copy = content.learner.course;
  const navigate = useNavigate();
  const modules = [...course.modules].sort((a, b) => a.order - b.order);
  // Start padding = the row's top / bottom padding (4px compact, 8px balanced); end 2px more.
  const rowPadding = density === 'compact' ? 'ps-1 pe-1.5' : 'ps-2 pe-2.5';

  return (
    <CollapsibleGroup type="multiple" defaultValue={modules.map(module => module.id)} hasDividers>
      {modules.map(module => {
        const lessons = [...module.lessons].sort((a, b) => a.order - b.order);
        return (
          <Collapsible
            key={module.id}
            value={module.id}
            trigger={
              <VStack gap={0.5}>
                <Text type="label" weight="bold">
                  {module.title}
                </Text>
                {/* <Text type="supporting" color="secondary">
                  {content.learner.course.moduleProgress(requiredDone, required, optional)}
                </Text> */}
              </VStack>
            }
          >
            <List density={density} edge="padded">
              {lessons.map(lesson => (
                <ListItem
                  key={lesson.id}
                  href={lesson.is_locked ? undefined : lessonHref(lesson)}
                  // A List link row only follows its link from the title (a mouse click on the
                  // icon or the padding does nothing): the whole row opens the lesson.
                  onClick={lesson.is_locked ? undefined : () => void navigate(lessonHref(lesson))}
                  isDisabled={lesson.is_locked}
                  isSelected={lesson.id === currentLessonId}
                  className={rowPadding}
                  startContent={<LessonKindIcon kind={lesson.kind} />}
                  // A size up from the row's default, and up to 2 lines before it is cut; the
                  // row's colors (selected, disabled) still apply.
                  label={
                    <Text type="large" color="inherit" maxLines={2}>
                      {lesson.is_locked ? copy.lockedLabel(lesson.title) : lesson.title}
                    </Text>
                  }
                  endContent={
                    <HStack gap={2} vAlign="center">
                      {lesson.is_optional && <Badge variant="neutral" label={copy.optionalBadge} />}
                      {lesson.is_locked ? (
                        <Tooltip content={copy.lockedHint}>
                          <span>
                            <AppIcon
                              icon={Lock}
                              size="sm"
                              color="primary"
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
