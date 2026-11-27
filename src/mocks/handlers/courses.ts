import {HttpResponse, http} from 'msw';
import type {CourseDetail, CourseSummary, LessonSummary} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {LearningStatus} from '@/shared/model/learningStatus';
import type {CourseRecord, UserRecord} from '../data/records';
import {activeGroupIds, db, rolesOf} from '../db';
import {apiError, apiPath, matches, paginate, permissionDenied, queryParams} from '../lib/http';
import {withUser} from '../lib/session';

/** Learner API (integration doc §7): published courses assigned to the user's active groups. */

function progressOf(user: UserRecord, course: CourseRecord) {
  return (
    db.progress.find(p => p.user_id === user.id && p.course_id === course.id) ?? {
      status: 'not_started' as LearningStatus,
      percent: 0,
    }
  );
}

function toSummary(user: UserRecord, course: CourseRecord): CourseSummary {
  const {status, percent} = progressOf(user, course);
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnail_url: course.thumbnail_url,
    status,
    percent,
  };
}

/** Lesson statuses derived from the course percent (no lesson tracking before phase 2). */
function toDetail(user: UserRecord, course: CourseRecord): CourseDetail {
  const summary = toSummary(user, course);
  const total = course.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  const done = Math.round((summary.percent / 100) * total);
  let index = 0;
  const lessonStatus = (): LearningStatus => {
    const position = index++;
    if (position < done) return 'completed';
    if (position === done && summary.status === 'in_progress') return 'in_progress';
    return 'not_started';
  };
  return {
    ...summary,
    modules: course.modules.map(module => ({
      id: module.id,
      title: module.title,
      order: module.order,
      lessons: module.lessons.map((lesson): LessonSummary => ({...lesson, status: lessonStatus()})),
    })),
  };
}

/** Courses visible to the learner, optionally narrowed to one group / topic. */
function visibleCourses(user: UserRecord, groupId?: string | null, topicId?: string | null) {
  const groupIds = activeGroupIds(user.id).filter(id => !groupId || id === groupId);
  const courseIds = new Set(
    db.assignments
      .filter(a => groupIds.includes(a.group_id) && (!topicId || a.topic_ids.includes(topicId)))
      .map(a => a.course_id),
  );
  return db.courses.filter(course => courseIds.has(course.id));
}

const isLearner = (user: UserRecord) => rolesOf(user).includes('learner');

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
      const paths = db.learningPaths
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
