import {useMemo} from 'react';
import {createReorderable} from '@astryxdesign/core';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {Text} from '@astryxdesign/core/Text';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {VStack} from '@astryxdesign/core/VStack';
import {Plus} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {
  availableLessonActions,
  availableModuleActions,
  LESSON_ACTIONS,
  MODULE_ACTIONS,
  type LessonAction,
  type ModuleAction,
} from '../config/lessonActions';
import {ADMIN_LESSON_KIND} from '../config/lessonKinds';
import {lessonSummary} from '../config/lessonSummary';
import {lessonIssue} from '../model/readiness';
import type {CatalogLesson, CatalogModule} from '../model/types';
import {LessonIssueBadge} from './LessonIssueBadge';

const copy = content.catalog;

export interface ModuleSectionProps {
  module: CatalogModule;
  /** Position among the course's modules (0-based) and how many there are. */
  index: number;
  moduleCount: number;
  surveyHref: (lessonId: string) => string;
  onModuleAction: (action: ModuleAction, module: CatalogModule) => void;
  onLessonAction: (action: LessonAction, lesson: CatalogLesson) => void;
  /** A lesson dropped at index `to` of this module. */
  onReorderLesson: (lessonId: string, to: number) => void;
  onAddLesson: (module: CatalogModule) => void;
}

/** One module: its heading and actions, then its lessons in order (drag or keyboard). */
export function ModuleSection({
  module,
  index,
  moduleCount,
  surveyHref,
  onModuleAction,
  onLessonAction,
  onReorderLesson,
  onAddLesson,
}: ModuleSectionProps) {
  const reorderable = useMemo(
    () => createReorderable({onReorder: ({key, to}) => onReorderLesson(String(key), to)}),
    [onReorderLesson],
  );
  const moduleActions = availableModuleActions(module, {index, count: moduleCount});

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={3} hAlign="between" vAlign="start">
          <VStack gap={0.5}>
            <Heading level={3} weight="semibold">
              {module.title}
            </Heading>
            <Text type="supporting" color="secondary">
              {copy.counts.lessons(module.lessons.length)}
            </Text>
          </VStack>
          <MoreMenu
            label={copy.module.actionsLabel(module.title)}
            alignment="end"
            items={moduleActions.map(action => ({
              id: action,
              label: MODULE_ACTIONS[action].label,
              icon: <AppIcon icon={MODULE_ACTIONS[action].icon} />,
              variant: MODULE_ACTIONS[action].isDestructive ? 'destructive' : undefined,
              onClick: () => onModuleAction(action, module),
            }))}
          />
        </HStack>

        {module.lessons.length === 0 ? (
          <Text color="secondary">{copy.module.emptyLessons}</Text>
        ) : (
          <List
            hasDividers
            edge="outset"
            reorderable={reorderable}
            header={<VisuallyHidden>{copy.module.lessonsLabel(module.title)}</VisuallyHidden>}
          >
            {module.lessons.map(lesson => {
              const issue = lessonIssue(lesson);
              const look = ADMIN_LESSON_KIND[lesson.kind];
              return (
                <ListItem
                  key={lesson.id}
                  itemKey={lesson.id}
                  startContent={<AppIcon icon={look.icon} label={look.label} />}
                  label={lesson.title}
                  description={lessonSummary(lesson)}
                  endContent={
                    <HStack gap={2} vAlign="center">
                      {lesson.is_required && (
                        <Badge variant="brand-soft" label={copy.lesson.required} />
                      )}
                      {issue && <LessonIssueBadge issue={issue} />}
                      <MoreMenu
                        label={copy.lesson.actionsLabel(lesson.title)}
                        alignment="end"
                        items={availableLessonActions(lesson, {moduleCount}).map(action => ({
                          id: action,
                          label: LESSON_ACTIONS[action].label,
                          icon: <AppIcon icon={LESSON_ACTIONS[action].icon} />,
                          variant: LESSON_ACTIONS[action].isDestructive ? 'destructive' : undefined,
                          ...(action === 'editSurvey'
                            ? {href: surveyHref(lesson.id)}
                            : {onClick: () => onLessonAction(action, lesson)}),
                        }))}
                      />
                    </HStack>
                  }
                />
              );
            })}
          </List>
        )}

        <HStack>
          <Button
            variant="ghost"
            label={copy.module.addLesson}
            icon={<AppIcon icon={Plus} />}
            onClick={() => onAddLesson(module)}
          />
        </HStack>
      </VStack>
    </Card>
  );
}
