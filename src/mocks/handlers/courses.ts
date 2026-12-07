import {HttpResponse, http} from 'msw';
import type {CourseDetail, CourseSummary, LessonSummary} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, UserRecord} from '../data/records';
import {activeGroupIds, db} from '../db';
import {learnerLessonRequired, learnerSettings} from '../lib/courseSettings';
import {apiError, apiPath, matches, paginate, permissionDenied, queryParams} from '../lib/http';
import {
  certificateOf,
  courseProgressOf,
  isLearner,
  lessonStatusOf,
  visibleCourses,
} from '../lib/learning';
import {withUser} from '../lib/session';

/** Learner API (integration doc §7): published courses assigned to the user's active groups. */

/** `groupId`: the group the list is narrowed to, whose settings then apply. */
function toSummary(user: UserRecord, course: CourseRecord, groupId?: string | null): CourseSummary {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnail_url: course.thumbnail_url,
    estimated_minutes: course.estimated_minutes,
    is_required: learnerSettings(user, course.id, groupId).is_required,
    ...courseProgressOf(user.id, course),
  };
}

function toDetail(user: UserRecord, course: CourseRecord): CourseDetail {
  const certificate = certificateOf(user.id, course.id);
  return {
    ...toSummary(user, course),
    certificate: certificate ? {id: certificate.id, issued_at: certificate.issued_at} : null,
    is_sequential: learnerSettings(user, course.id).is_sequential,
    modules: course.modules.map(module => ({
      id: module.id,
      title: module.title,
      order: module.order,
      lessons: module.lessons.map((lesson): LessonSummary => ({
        id: lesson.id,
        title: lesson.title,
        kind: lesson.kind,
        order: lesson.order,
        status: lessonStatusOf(user.id, lesson.id),
        is_required: learnerLessonRequired(user.id, course.id, lesson),
      })),
    })),
  };
}

export const courseHandlers = [
  http.get(
    apiPath(endpoints.courses),
    withUser(({request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const params = queryParams(request);
      const courses = visibleCourses(user, params.get('group'), params.get('topic'))
        .filter(course => matches(params.get('search'), course.title))
        .sort((a, b) => a.title.localeCompare(b.title, 'vi'))
        .map(course => toSummary(user, course, params.get('group')));
      return paginate(request, courses);
    }),
  ),

  http.get(
    apiPath(endpoints.course(':courseId')),
    withUser<{courseId: string}>(({params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const course = visibleCourses(user).find(candidate => candidate.id === params.courseId);
      if (!course) return apiError(404, 'course_not_found', 'Không tìm thấy khoá học.');
      return HttpResponse.json(toDetail(user, course));
    }),
  ),

  http.get(
    apiPath(endpoints.learningPaths),
    withUser(({request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const visible = new Map(visibleCourses(user).map(course => [course.id, course]));
      // The paths of the learner's groups (each group owns its paths).
      const groupIds = new Set(activeGroupIds(user.id));
      const paths = db.learningPaths
        .filter(path => groupIds.has(path.group_id))
        .map(path => ({
          id: path.id,
          title: path.title,
          description: path.description,
          cover_url: path.cover_url,
          courses: path.course_ids
            .map(id => visible.get(id))
            .filter((course): course is CourseRecord => Boolean(course))
            .map(course => toSummary(user, course)),
        }))
        .filter(path => path.courses.length > 0);
      return paginate(request, paths);
    }),
  ),
];
