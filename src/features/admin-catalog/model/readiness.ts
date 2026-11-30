import type {CatalogCourse, CatalogLesson} from './types';

/**
 * Whether a lesson is ready for learners — the same rule the API applies on publish
 * (409 `course_not_ready`): every lesson has its content, encoded / validated.
 */
export type LessonIssue =
  'no_content' | 'uploading' | 'processing' | 'validating' | 'failed' | 'invalid' | 'no_questions';

/** Still being worked on by the server: the course page polls while one is left. */
export const PENDING_ISSUES: readonly LessonIssue[] = ['uploading', 'processing', 'validating'];

export function lessonIssue(lesson: CatalogLesson): LessonIssue | null {
  switch (lesson.kind) {
    case 'video':
      if (!lesson.video) return 'no_content';
      return lesson.video.state === 'ready' ? null : lesson.video.state;
    case 'scorm':
      if (!lesson.scorm_package) return 'no_content';
      return lesson.scorm_package.state === 'ready' ? null : lesson.scorm_package.state;
    case 'survey':
      return lesson.survey?.questions.length ? null : 'no_questions';
  }
}

export interface CourseIssue {
  lesson: CatalogLesson;
  moduleTitle: string;
  issue: LessonIssue;
}

/** Lessons that block publishing, in course order. */
export function courseIssues(course: CatalogCourse): CourseIssue[] {
  return course.modules.flatMap(module =>
    module.lessons.flatMap(lesson => {
      const issue = lessonIssue(lesson);
      return issue ? [{lesson, moduleTitle: module.title, issue}] : [];
    }),
  );
}

export const hasLessons = (course: CatalogCourse) =>
  course.modules.some(module => module.lessons.length > 0);

export const isPublishable = (course: CatalogCourse) =>
  hasLessons(course) && courseIssues(course).length === 0;

/** An upload is still being encoded or validated somewhere in the course. */
export const hasPendingWork = (course: CatalogCourse) =>
  courseIssues(course).some(({issue}) => PENDING_ISSUES.includes(issue));
