import type {LessonKind} from './types';
import type {CourseDetail, CourseSummary, LearningPath, LessonSummary} from './types';

/** Pure helpers over learner API data (no API fields are invented). */

export interface OutlineLesson extends LessonSummary {
  moduleId: string;
  moduleTitle: string;
}

const byOrder = (a: {order: number}, b: {order: number}) => a.order - b.order;

/** Lessons in reading order, each tagged with its module. */
export function flattenLessons(course: CourseDetail): OutlineLesson[] {
  return [...course.modules].sort(byOrder).flatMap(module =>
    [...module.lessons].sort(byOrder).map(lesson => ({
      ...lesson,
      moduleId: module.id,
      moduleTitle: module.title,
    })),
  );
}

const isOpen = (lesson: LessonSummary) => !lesson.is_locked;

/**
 * Where to (re)start: the open lesson in progress, else the first open unfinished one, else
 * the first open one. Locked lessons (sequential group) are never offered.
 */
export function nextLesson(course: CourseDetail): OutlineLesson | undefined {
  const lessons = flattenLessons(course).filter(isOpen);
  return (
    lessons.find(lesson => lesson.status === 'in_progress') ??
    lessons.find(lesson => lesson.status !== 'completed') ??
    lessons[0]
  );
}

/** Previous / next lesson to open: locked lessons are skipped. */
export function lessonNeighbours(course: CourseDetail, lessonId: string) {
  const lessons = flattenLessons(course);
  const index = lessons.findIndex(lesson => lesson.id === lessonId);
  return {
    current: lessons[index],
    previous: index > 0 ? lessons.slice(0, index).findLast(isOpen) : undefined,
    next: index >= 0 ? lessons.slice(index + 1).find(isOpen) : undefined,
  };
}

/** Required lessons first: optional ones do not count toward completion. */
export function moduleCounts(lessons: readonly LessonSummary[]) {
  const required = lessons.filter(lesson => !lesson.is_optional);
  return {
    required: required.length,
    requiredDone: required.filter(lesson => lesson.status === 'completed').length,
    optional: lessons.length - required.length,
  };
}

export interface CourseCounts {
  modules: number;
  /** Every lesson, optional ones included. */
  lessons: number;
  /** Completed lessons, optional ones included. */
  completed: number;
  /** Lessons that count toward the course percent and the certificate. */
  required: number;
  requiredCompleted: number;
  optional: number;
  byKind: Record<LessonKind, number>;
}

export function countLessons(course: CourseDetail): CourseCounts {
  const lessons = flattenLessons(course);
  const byKind: Record<LessonKind, number> = {video: 0, scorm: 0, survey: 0};
  const required = moduleCounts(lessons);
  lessons.forEach(lesson => {
    byKind[lesson.kind] += 1;
  });
  return {
    modules: course.modules.length,
    lessons: lessons.length,
    completed: lessons.filter(lesson => lesson.status === 'completed').length,
    required: required.required,
    requiredCompleted: required.requiredDone,
    optional: required.optional,
    byKind,
  };
}

export interface ProgressSummary {
  total: number;
  completed: number;
  /** Average of the courses' percent (0–100). */
  percent: number;
}

export function summarizeCourses(courses: readonly CourseSummary[]): ProgressSummary {
  const total = courses.length;
  return {
    total,
    completed: courses.filter(course => course.status === 'completed').length,
    percent: total
      ? Math.round(courses.reduce((sum, course) => sum + course.percent, 0) / total)
      : 0,
  };
}

export function pathProgress(path: LearningPath): ProgressSummary {
  return summarizeCourses(path.courses);
}

/** Course to resume: the furthest one in progress, else the first not started. */
export function pickResumeCourse(courses: readonly CourseSummary[]): CourseSummary | undefined {
  const inProgress = courses
    .filter(course => course.status === 'in_progress')
    .sort((a, b) => b.percent - a.percent);
  return inProgress[0] ?? courses.find(course => course.status === 'not_started');
}

/** Given name for greetings: Vietnamese names end with it ("Nguyễn Văn An" → "An"). */
export function givenName(fullName: string): string {
  return fullName.trim().split(/\s+/).at(-1) ?? fullName;
}
