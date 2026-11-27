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

/** Where to (re)start: the lesson in progress, else the first unfinished, else the first. */
export function nextLesson(course: CourseDetail): OutlineLesson | undefined {
  const lessons = flattenLessons(course);
  return (
    lessons.find(lesson => lesson.status === 'in_progress') ??
    lessons.find(lesson => lesson.status !== 'completed') ??
    lessons[0]
  );
}

export function lessonNeighbours(course: CourseDetail, lessonId: string) {
  const lessons = flattenLessons(course);
  const index = lessons.findIndex(lesson => lesson.id === lessonId);
  return {
    current: lessons[index],
    previous: index > 0 ? lessons[index - 1] : undefined,
    next: index >= 0 ? lessons[index + 1] : undefined,
  };
}

export interface CourseCounts {
  modules: number;
  lessons: number;
  completed: number;
  byKind: Record<LessonKind, number>;
}

export function countLessons(course: CourseDetail): CourseCounts {
  const lessons = flattenLessons(course);
  const byKind: Record<LessonKind, number> = {video: 0, scorm: 0, survey: 0};
  lessons.forEach(lesson => {
    byKind[lesson.kind] += 1;
  });
  return {
    modules: course.modules.length,
    lessons: lessons.length,
    completed: lessons.filter(lesson => lesson.status === 'completed').length,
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
