import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  CourseDetail,
  CourseListParams,
  CourseSummary,
  LearningPath,
  LessonDetail,
  LessonProgress,
  ScormLaunch,
  VideoProgressInput,
} from '../model/types';

/** Integration doc §7 — requires the `learner` role. */
export const learnerApi = {
  listCourses({group, topic, search, ...page}: CourseListParams = {}) {
    return apiRequest<Paginated<CourseSummary>>(endpoints.courses, {
      query: {group, topic, search, ...toPageQuery(page)},
    });
  },

  /** 404 `course_not_found` when it does not exist or is not assigned. */
  getCourse(courseId: string) {
    return apiRequest<CourseDetail>(endpoints.course(courseId));
  },

  listLearningPaths() {
    return apiRequest<Paginated<LearningPath>>(endpoints.learningPaths);
  },

  /* Phase 2 — proposed (docs/phase2-api-de-xuat.md) */

  /** Lesson with its content (video stream / SCORM version) and own progress. 404 `lesson_not_found`. */
  getLesson(lessonId: string) {
    return apiRequest<LessonDetail>(endpoints.lesson(lessonId));
  },

  /** Video heartbeat. `keepalive` when the page may be closing. */
  reportVideoProgress(lessonId: string, input: VideoProgressInput, {keepalive = false} = {}) {
    return apiRequest<LessonProgress>(endpoints.lessonProgress(lessonId), {
      method: 'POST',
      body: input,
      keepalive,
    });
  },

  /** Starts (or resumes) the SCORM attempt; the player URL carries a 4-hour token. */
  launchScorm(lessonId: string) {
    return apiRequest<ScormLaunch>(endpoints.scormLaunch(lessonId), {method: 'POST'});
  },
};
