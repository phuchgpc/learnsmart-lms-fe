import type {CourseSettings, CourseSettingsUpdate} from './types';

/** Pure helpers behind the course settings form. */

export function allLessonIds(settings: Pick<CourseSettings, 'modules'>): string[] {
  return settings.modules.flatMap(module => module.lessons.map(lesson => lesson.id));
}

/** Adds or removes a lesson from the optional list (order is kept stable). */
export function setOptional(ids: readonly string[], lessonId: string, isOptional: boolean) {
  const rest = ids.filter(id => id !== lessonId);
  return isOptional ? [...rest, lessonId] : rest;
}

/** The backend refuses a course whose lessons are all optional (`invalid_course_settings`). */
export function hasRequiredLesson(
  settings: Pick<CourseSettings, 'modules'>,
  optionalIds: readonly string[],
): boolean {
  const optional = new Set(optionalIds);
  return allLessonIds(settings).some(id => !optional.has(id));
}

/** Required / optional lesson counts of one module. */
export function optionalCount(
  module: CourseSettings['modules'][number],
  optionalIds: readonly string[],
) {
  const optional = new Set(optionalIds);
  const total = module.lessons.length;
  const optionalLessons = module.lessons.filter(lesson => optional.has(lesson.id)).length;
  return {total, optional: optionalLessons};
}

const sorted = (ids: readonly string[]) => [...ids].sort();

/** Does the form differ from what the server has? */
export function isSettingsDirty(saved: CourseSettings, draft: CourseSettingsUpdate): boolean {
  return (
    saved.learning_mode !== draft.learning_mode ||
    saved.allow_seek !== (draft.allow_seek ?? saved.allow_seek) ||
    sorted(saved.optional_lesson_ids).join('|') !== sorted(draft.optional_lesson_ids).join('|')
  );
}
