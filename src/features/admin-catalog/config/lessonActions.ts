import {
  ArrowDown,
  ArrowUp,
  ArrowRightLeft,
  ClipboardPen,
  PencilLine,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import type {CatalogLesson, CatalogModule} from '../model/types';

const lessonCopy = content.catalog.lesson.actions;
const moduleCopy = content.catalog.module.actions;

interface ActionConfig<Subject, Context> {
  label: string;
  icon: LucideIcon;
  isDestructive?: boolean;
  isAvailable: (subject: Subject, context: Context) => boolean;
}

/* Lessons --------------------------------------------------------------------- */

export type LessonAction = 'edit' | 'editSurvey' | 'retry' | 'move' | 'remove';

interface LessonContext {
  moduleCount: number;
}

/** Actions on a lesson as data; "editSurvey" is a link to the survey editor. */
export const LESSON_ACTIONS: Record<LessonAction, ActionConfig<CatalogLesson, LessonContext>> = {
  edit: {label: lessonCopy.edit, icon: PencilLine, isAvailable: l => l.kind !== 'survey'},
  editSurvey: {
    label: lessonCopy.editSurvey,
    icon: ClipboardPen,
    isAvailable: l => l.kind === 'survey',
  },
  retry: {
    label: lessonCopy.retry,
    icon: RotateCcw,
    isAvailable: l => l.video?.state === 'failed',
  },
  move: {
    label: lessonCopy.move,
    icon: ArrowRightLeft,
    isAvailable: (_, context) => context.moduleCount > 1,
  },
  remove: {label: lessonCopy.remove, icon: Trash2, isDestructive: true, isAvailable: () => true},
};

const LESSON_ORDER: readonly LessonAction[] = ['edit', 'editSurvey', 'retry', 'move', 'remove'];

export const availableLessonActions = (lesson: CatalogLesson, context: LessonContext) =>
  LESSON_ORDER.filter(action => LESSON_ACTIONS[action].isAvailable(lesson, context));

/* Modules --------------------------------------------------------------------- */

export type ModuleAction = 'rename' | 'moveUp' | 'moveDown' | 'remove';

interface ModuleContext {
  index: number;
  count: number;
}

export const MODULE_ACTIONS: Record<ModuleAction, ActionConfig<CatalogModule, ModuleContext>> = {
  rename: {label: moduleCopy.rename, icon: PencilLine, isAvailable: () => true},
  moveUp: {label: moduleCopy.moveUp, icon: ArrowUp, isAvailable: (_, c) => c.index > 0},
  moveDown: {
    label: moduleCopy.moveDown,
    icon: ArrowDown,
    isAvailable: (_, c) => c.index < c.count - 1,
  },
  remove: {label: moduleCopy.remove, icon: Trash2, isDestructive: true, isAvailable: () => true},
};

const MODULE_ORDER: readonly ModuleAction[] = ['rename', 'moveUp', 'moveDown', 'remove'];

export const availableModuleActions = (module: CatalogModule, context: ModuleContext) =>
  MODULE_ORDER.filter(action => MODULE_ACTIONS[action].isAvailable(module, context));
