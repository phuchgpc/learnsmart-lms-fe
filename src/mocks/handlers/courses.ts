import {HttpResponse, http} from 'msw';
import type {CourseDetail, CourseSummary, LessonSummary} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, UserRecord} from '../data/records';
import {activeGroupIds, db} from '../db';
import {apiError, apiPath, matches, paginate, permissionDenied, queryParams} from '../lib/http';
import {
  certificateOf,
  courseProgressOf,
  isLearner,
  lessonFlagsOf,
  lessonStatusOf,
  ruleGroupOf,
  settingsOf,
  visibleCourses,
} from '../lib/learning';
import {withUser} from '../lib/session';

/** Learner API (integration doc §7): published courses assigned to the user's active groups. */

function toSummary(user: UserRecord, course: CourseRecord): CourseSummary {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnail_url: course.thumbnail_url,
    estimated_minutes: course.estimated_minutes,
    ...courseProgressOf(user.id, course),
  };
}

function toDetail(user: UserRecord, course: CourseRecord, groupId: string | null): CourseDetail {
  const certificate = certificateOf(user.id, course.id);
  const group = ruleGroupOf(user, course.id, groupId);
  const settings = settingsOf(group?.id ?? '', course.id);
  const flags = lessonFlagsOf(user.id, course, settings);
  return {
    ...toSummary(user, course),
    ...courseProgressOf(user.id, course, new Set(settings.optional_lesson_ids)),
    group_id: group?.id ?? '',
    learning_mode: settings.learning_mode,
    certificate: certificate
      ? {id: certificate.id, issued_at: certificate.issued_at, status: 'ready'}
      : null,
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
        is_optional: flags.get(lesson.id)?.is_optional ?? false,
        is_locked: flags.get(lesson.id)?.is_locked ?? false,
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
        .map(course => toSummary(user, course));
      return paginate(request, courses);
    }),
  ),

  http.get(
    apiPath(endpoints.course(':courseId')),
    withUser<{courseId: string}>(({request, params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const groupId = queryParams(request).get('group');
      const course = visibleCourses(user, groupId).find(
        candidate => candidate.id === params.courseId,
      );
      if (!course) return apiError(404, 'course_not_found', 'Không tìm thấy khoá học.');
      return HttpResponse.json(toDetail(user, course, groupId));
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
