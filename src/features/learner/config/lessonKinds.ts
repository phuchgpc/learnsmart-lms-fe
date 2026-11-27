import {ClipboardList, MonitorPlay, PlayCircle, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import type {LessonKind} from '../model/types';

/** Lesson kind → icon + label. */
export const LESSON_KINDS: Record<LessonKind, {icon: LucideIcon; label: string}> = {
  video: {icon: PlayCircle, label: content.learner.lessonKinds.video},
  scorm: {icon: MonitorPlay, label: content.learner.lessonKinds.scorm},
  survey: {icon: ClipboardList, label: content.learner.lessonKinds.survey},
};

/** Display order of kinds in course stats. */
export const LESSON_KIND_ORDER: readonly LessonKind[] = ['video', 'scorm', 'survey'];
