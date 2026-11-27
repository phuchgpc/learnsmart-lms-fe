import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {CourseDetail, CourseListParams, CourseSummary, LearningPath} from '../model/types';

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
};
