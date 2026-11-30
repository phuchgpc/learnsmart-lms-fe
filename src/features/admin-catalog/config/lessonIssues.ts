import type {BadgeProps} from '@astryxdesign/core/Badge';
import {CircleAlert, CircleX, LoaderCircle, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import type {LessonIssue} from '../model/readiness';

const copy = content.catalog.lesson.issues;

/** Why a lesson is not ready → badge (icon + text). Pending work is info, failures error. */
export const LESSON_ISSUE_STYLES: Record<
  LessonIssue,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  no_content: {icon: CircleAlert, badge: 'warning', label: copy.no_content},
  uploading: {icon: LoaderCircle, badge: 'info', label: copy.uploading},
  processing: {icon: LoaderCircle, badge: 'info', label: copy.processing},
  validating: {icon: LoaderCircle, badge: 'info', label: copy.validating},
  failed: {icon: CircleX, badge: 'error', label: copy.failed},
  invalid: {icon: CircleX, badge: 'error', label: copy.invalid},
  no_questions: {icon: CircleAlert, badge: 'warning', label: copy.no_questions},
};
