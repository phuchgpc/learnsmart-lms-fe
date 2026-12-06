import {flattenLessons} from './progress';
import type {CourseDetail} from './types';

/**
 * Lessons the learner cannot open yet. Only a course taken in order (`is_sequential`) has any:
 * a lesson opens once the one before it is completed — and stays open once started or done.
 * The first lesson is always open. The backend decides in the end (403 `lesson_locked`); this
 * only drives what the screens offer.
 */
export function lockedLessonIds(
  course: Pick<CourseDetail, 'is_sequential' | 'modules'>,
): ReadonlySet<string> {
  const locked = new Set<string>();
  if (!course.is_sequential) return locked;
  const lessons = flattenLessons(course as CourseDetail);
  lessons.forEach((lesson, index) => {
    if (index === 0 || lesson.status !== 'not_started') return;
    if (lessons[index - 1]?.status !== 'completed') locked.add(lesson.id);
  });
  return locked;
}
