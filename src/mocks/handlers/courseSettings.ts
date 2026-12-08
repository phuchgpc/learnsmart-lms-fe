import {HttpResponse, http} from 'msw';
import type {CourseSettings, SettingsLessonKind} from '@/features/admin-groups/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {GroupRecord} from '../data/records';
import {commit, db} from '../db';
import {resolveGroup} from '../lib/groupAccess';
import {apiError, apiPath, readJson, validationError} from '../lib/http';
import {settingsOf} from '../lib/learning';
import {withUser} from '../lib/session';

/** Course settings of a group (learning mode, optional lessons): read by both admins, written by the course admin. */

const notAssigned = () =>
  apiError(404, 'group_course_not_found', 'Khoá học chưa được gán cho nhóm.');

function toSettings(group: GroupRecord, courseId: string): CourseSettings | null {
  const course = db.courses.find(candidate => candidate.id === courseId);
  const isAssigned = db.assignments.some(a => a.group_id === group.id && a.course_id === courseId);
  if (!course || !isAssigned) return null;
  const record = settingsOf(group.id, courseId);
  const optional = new Set(record.optional_lesson_ids);
  return {
    learning_mode: record.learning_mode,
    allow_seek: record.allow_seek !== false,
    optional_lesson_ids: [...optional],
    modules: [...course.modules]
      .sort((a, b) => a.order - b.order)
      .map(module => ({
        id: module.id,
        title: module.title,
        lessons: [...module.lessons]
          .sort((a, b) => a.order - b.order)
          .map(lesson => ({
            id: lesson.id,
            title: lesson.title,
            kind: lesson.kind as SettingsLessonKind,
            order: lesson.order,
            is_optional: optional.has(lesson.id),
          })),
      })),
  };
}

export const courseSettingsHandlers = [
  http.get(
    apiPath(endpoints.groupCourseSettings(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'oversee');
      if (error) return error;
      const settings = toSettings(group, params.courseId);
      return settings ? HttpResponse.json(settings) : notAssigned();
    }),
  ),

  http.put(
    apiPath(endpoints.groupCourseSettings(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'courses');
      if (error) return error;
      const current = toSettings(group, params.courseId);
      if (!current) return notAssigned();
      const body = await readJson<{
        learning_mode: string;
        optional_lesson_ids: string[];
        allow_seek?: boolean;
      }>(request);
      if (body.learning_mode !== 'free' && body.learning_mode !== 'sequential') {
        return validationError({learning_mode: ['Lựa chọn không hợp lệ.']});
      }
      const ids = Array.isArray(body.optional_lesson_ids) ? body.optional_lesson_ids : [];
      const lessonIds = current.modules.flatMap(module => module.lessons.map(lesson => lesson.id));
      if (
        ids.some(id => !lessonIds.includes(id)) ||
        (lessonIds.length > 0 && lessonIds.every(id => ids.includes(id)))
      ) {
        return apiError(
          400,
          'invalid_course_settings',
          'Cài đặt không hợp lệ: phải còn ít nhất một bài bắt buộc.',
        );
      }
      db.courseSettings = db.courseSettings.filter(
        row => !(row.group_id === group.id && row.course_id === params.courseId),
      );
      db.courseSettings.push({
        group_id: group.id,
        course_id: params.courseId,
        learning_mode: body.learning_mode,
        optional_lesson_ids: ids,
        allow_seek: body.allow_seek ?? current.allow_seek,
      });
      commit();
      return HttpResponse.json(toSettings(group, params.courseId));
    }),
  ),
];
