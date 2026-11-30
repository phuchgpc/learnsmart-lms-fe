import type {LucideIcon} from 'lucide-react';
import {LESSON_KINDS} from '@/features/learner/config/lessonKinds';
import type {LessonKind} from '@/features/learner/model/types';
import {content} from '@/content/vi';
import {UPLOAD_RULES, type UploadKind} from '../model/types';

const copy = content.catalog.lesson;

const KIND_ORDER: readonly LessonKind[] = ['video', 'scorm', 'survey'];

/** Lesson kinds as authors see them: icon, name, what the content is. */
export const ADMIN_LESSON_KIND: Record<
  LessonKind,
  {kind: LessonKind; icon: LucideIcon; label: string; description: string}
> = Object.fromEntries(
  KIND_ORDER.map(kind => [
    kind,
    {
      kind,
      icon: LESSON_KINDS[kind].icon,
      label: copy.kinds[kind].label,
      description: copy.kinds[kind].description,
    },
  ]),
) as Record<LessonKind, {kind: LessonKind; icon: LucideIcon; label: string; description: string}>;

export const ADMIN_LESSON_KINDS = KIND_ORDER.map(kind => ADMIN_LESSON_KIND[kind]);

/** The upload a lesson kind takes; surveys take none. */
export const uploadKindOf = (kind: LessonKind): UploadKind | null =>
  kind === 'survey' ? null : kind;

/** `accept` attribute of the file picker. */
export const acceptFor = (kind: UploadKind) =>
  `.${UPLOAD_RULES[kind].extension},${UPLOAD_RULES[kind].contentType}`;

/** Why the file cannot be uploaded as this kind, or null. */
export function fileProblem(kind: UploadKind, file: File): string | null {
  const rules = UPLOAD_RULES[kind];
  if (file.name.split('.').pop()?.toLowerCase() !== rules.extension) {
    return copy.validation.fileType[kind];
  }
  if (file.size > rules.maxBytes) return copy.validation.tooLarge[kind];
  return null;
}
