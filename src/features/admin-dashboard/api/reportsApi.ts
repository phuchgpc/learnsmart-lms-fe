import type {DownloadLink} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  CourseLearner,
  CourseLearnerListParams,
  CourseReport,
  Dashboard,
  DashboardParams,
  LearnerProgress,
  SurveyResponseItem,
  SurveyResponseListParams,
  SurveyResults,
} from '../model/types';

/**
 * Phase 3 (proposed API, docs/phase3-api-de-xuat.md §3) — group admin only. A group the
 * user does not administer → 404 `group_not_found` / 403 `permission_denied`, as in §8.
 */
export const reportsApi = {
  getDashboard({group}: DashboardParams = {}) {
    return apiRequest<Dashboard>(endpoints.dashboard, {query: {group}});
  },

  /** 404 `group_course_not_found` when the course is not assigned to the group. */
  getCourseReport(groupId: string, courseId: string) {
    return apiRequest<CourseReport>(endpoints.groupCourseReport(groupId, courseId));
  },
  listCourseLearners(
    groupId: string,
    courseId: string,
    {status, search, ...page}: CourseLearnerListParams = {},
  ) {
    return apiRequest<Paginated<CourseLearner>>(endpoints.groupCourseLearners(groupId, courseId), {
      query: {status, search, ...toPageQuery(page)},
    });
  },

  /** 404 `learner_not_found` when the user is not a member of the group. */
  getLearnerProgress(groupId: string, userId: string) {
    return apiRequest<LearnerProgress>(endpoints.learnerProgress(userId), {
      query: {group: groupId},
    });
  },

  /** 404 `survey_not_found` when the lesson is not a survey of the group's courses. */
  getSurveyResults(groupId: string, lessonId: string) {
    return apiRequest<SurveyResults>(endpoints.groupSurvey(groupId, lessonId));
  },
  listSurveyResponses(
    groupId: string,
    lessonId: string,
    {search, ...page}: SurveyResponseListParams = {},
  ) {
    return apiRequest<Paginated<SurveyResponseItem>>(
      endpoints.groupSurveyResponses(groupId, lessonId),
      {query: {search, ...toPageQuery(page)}},
    );
  },
  /** Short-lived link to a CSV of every response (UTF-8, opens in Excel). */
  getSurveyExport(groupId: string, lessonId: string) {
    return apiRequest<DownloadLink>(endpoints.groupSurveyExport(groupId, lessonId));
  },
};
