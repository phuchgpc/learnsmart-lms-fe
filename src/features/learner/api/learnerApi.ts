import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {LearningStatus} from '@/shared/model/learningStatus';
import type {
  Certificate,
  CourseDetail,
  CourseListParams,
  CourseSummary,
  DownloadLink,
  LearningPath,
  LessonDetail,
  LessonProgress,
  LessonSurveyAnswer,
  ScormLaunch,
  SurveySubmitResult,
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
  getCourse(courseId: string, group?: string) {
    return apiRequest<CourseDetail>(endpoints.course(courseId), {query: {group}});
  },

  listLearningPaths() {
    return apiRequest<Paginated<LearningPath>>(endpoints.learningPaths);
  },

  /** Lesson page (doc §7.6): the content part for its kind. 404 `lesson_not_found`. */
  getLesson(lessonId: string, group?: string) {
    return apiRequest<LessonDetail>(endpoints.lesson(lessonId), {query: {group}});
  },

  /** Video position (doc §7.7), about every 10 s. `keepalive` when the page may be closing. */
  reportVideoProgress(
    lessonId: string,
    input: VideoProgressInput,
    {keepalive = false, group}: {keepalive?: boolean; group?: string} = {},
  ) {
    return apiRequest<LessonProgress>(endpoints.lessonProgress(lessonId), {
      method: 'PUT',
      body: input,
      query: {group},
      keepalive,
    });
  },

  /** Opens a SCORM session (doc §7.5): `cmi` to seed the runtime, `launch_url` for the iframe. */
  launchScorm(lessonId: string, group?: string) {
    return apiRequest<ScormLaunch>(endpoints.scormLaunch(lessonId), {
      method: 'POST',
      query: {group},
    });
  },

  /** Saves SCORM values; 204. 400 `invalid_cmi` rejects the whole commit. */
  commitScorm(
    lessonId: string,
    values: Record<string, string>,
    {
      isFinal = false,
      keepalive = false,
      group,
    }: {isFinal?: boolean; keepalive?: boolean; group?: string} = {},
  ) {
    return apiRequest<{status: LearningStatus; percent: number}>(
      isFinal ? endpoints.scormTerminate(lessonId) : endpoints.scormCommit(lessonId),
      {method: 'POST', body: {values}, query: {group}, keepalive},
    );
  },

  /** Once per learner (doc §7.8). 400 `invalid_answers` (errors by question id); 409 if sent. */
  submitSurvey(lessonId: string, answers: LessonSurveyAnswer[], group?: string) {
    return apiRequest<SurveySubmitResult>(endpoints.lessonSurvey(lessonId), {
      method: 'POST',
      body: {answers},
      query: {group},
    });
  },

  /** The learner's certificates, newest first. */
  listCertificates() {
    return apiRequest<Paginated<Certificate>>(endpoints.certificates);
  },

  /** Short-lived link (5 min) to the PDF. 409 `certificate_not_ready` while it is generated. */
  getCertificateDownload(certificateId: string) {
    return apiRequest<DownloadLink>(endpoints.certificateDownload(certificateId));
  },
};
