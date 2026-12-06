import {HttpResponse, http} from 'msw';
import {
  GROUP_COVER_RULES,
  type Group,
  type GroupCourse,
  type GroupCourseDetail,
} from '@/features/admin-groups/model/types';
import {GROUP_COVER_PRESETS, groupCoverUrl} from '@/shared/config/groupCovers';
import {endpoints} from '@/lib/api/endpoints';
import type {GroupRecord, UserRecord} from '../data/records';
import {canSeeGroup, commit, db, isCourseAdminOf, isGroupAdminOf, newId, seatsUsed} from '../db';
import {courseDefaults, lessonRequiredIn, settingsOf} from '../lib/courseSettings';
import {resolveGroup} from '../lib/groupAccess';
import {
  apiError,
  apiPath,
  matches,
  noContent,
  paginate,
  queryParams,
  readJson,
  throttled,
  validationError,
} from '../lib/http';
import {withUser} from '../lib/session';
import {hit} from '../lib/throttle';

/** Groups, topics and assigned courses (integration doc §8.1, §8.3, §8.4). */

function toGroup(group: GroupRecord, user: UserRecord): Group {
  const used = seatsUsed(group);
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    cover_url: group.cover_url,
    accent_color: group.accent_color,
    seat_limit: group.seat_limit,
    seats_used: used,
    seats_left: Math.max(group.seat_limit - used, 0),
    is_admin: isGroupAdminOf(group, user.id),
    is_course_admin: isCourseAdminOf(group, user.id),
    created_at: group.created_at,
  };
}

function toGroupCourse(groupId: string, courseId: string): GroupCourse | null {
  const assignment = db.assignments.find(a => a.group_id === groupId && a.course_id === courseId);
  const course = db.courses.find(c => c.id === courseId);
  if (!assignment || !course) return null;
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnail_url: course.thumbnail_url,
    published_at: course.published_at,
    ...settingsOf(assignment, course),
    topics: db.topics
      .filter(topic => assignment.topic_ids.includes(topic.id))
      .map(({id, name}) => ({id, name})),
    assigned_at: assignment.assigned_at,
  };
}

/** The course with its lessons as this group takes them (video "must watch" flags). */
function toGroupCourseDetail(groupId: string, courseId: string): GroupCourseDetail | null {
  const summary = toGroupCourse(groupId, courseId);
  const assignment = db.assignments.find(a => a.group_id === groupId && a.course_id === courseId);
  const course = db.courses.find(c => c.id === courseId);
  if (!summary || !assignment || !course) return null;
  return {
    ...summary,
    modules: course.modules.map(module => ({
      id: module.id,
      title: module.title,
      lessons: module.lessons.map(lesson => ({
        id: lesson.id,
        title: lesson.title,
        kind: lesson.kind,
        is_required: lessonRequiredIn(assignment, lesson),
      })),
    })),
  };
}

const groupCourseNotFound = () =>
  apiError(404, 'group_course_not_found', 'Khoá học chưa được gán cho lớp.');

const topicNotFound = () => apiError(404, 'topic_not_found', 'Không tìm thấy topic.');
const topicExists = () => apiError(409, 'topic_exists', 'Topic này đã có trong lớp.');

export const groupHandlers = [
  /* §8.1 Groups ----------------------------------------------------------- */

  http.get(
    apiPath(endpoints.groups),
    withUser(({request, user}) => {
      const groups = db.groups
        .filter(group => canSeeGroup(group, user.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        .map(group => toGroup(group, user));
      return paginate(request, groups);
    }),
  ),

  http.get(
    apiPath(endpoints.group(':groupId')),
    withUser<{groupId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      return error ?? HttpResponse.json(toGroup(group, user));
    }),
  ),

  http.patch(
    apiPath(endpoints.group(':groupId')),
    withUser<{groupId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const body = await readJson<{
        name?: string;
        description?: string;
        accent_color?: string | null;
      }>(request);
      // `#RRGGBB` in any case, or null to go back to the default.
      const accent = body.accent_color?.toLowerCase() ?? null;
      if (accent !== null && !/^#[0-9a-f]{6}$/.test(accent)) {
        return validationError({accent_color: ['Mã màu phải có dạng #RRGGBB.']});
      }
      if (body.name !== undefined) {
        const name = body.name.trim();
        if (!name) return validationError({name: ['Không được để trống.']});
        if (db.groups.some(other => other.id !== group.id && other.name === name)) {
          return apiError(409, 'group_name_taken', 'Tên lớp đã được dùng.');
        }
        group.name = name;
      }
      if (body.description !== undefined) group.description = body.description;
      if (body.accent_color !== undefined) group.accent_color = accent;
      commit();
      return HttpResponse.json(toGroup(group, user));
    }),
  ),

  http.post(
    apiPath(endpoints.groupCover(':groupId')),
    withUser<{groupId: string}>(async ({request, params, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const image = (await request.formData()).get('image');
      if (!(image instanceof File)) return validationError({image: ['Chưa chọn ảnh.']});
      if (!(GROUP_COVER_RULES.accept as readonly string[]).includes(image.type)) {
        return validationError({image: ['Chỉ nhận ảnh JPEG, PNG hoặc WebP.']});
      }
      if (image.size > GROUP_COVER_RULES.maxBytes) {
        return validationError({image: ['Ảnh vượt quá 50 MB.']});
      }
      // A preset the app sent as a file keeps its static URL, so it survives a page reload
      // (blob URLs of other uploads do not; a real backend stores both on R2).
      const preset = GROUP_COVER_PRESETS.find(name => image.name === `${name}.webp`);
      group.cover_url = preset ? groupCoverUrl(preset) : URL.createObjectURL(image);
      commit();
      return HttpResponse.json(toGroup(group, user));
    }),
  ),

  http.delete(
    apiPath(endpoints.groupCover(':groupId')),
    withUser<{groupId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      group.cover_url = null;
      commit();
      return noContent();
    }),
  ),

  /* §8.3 Topics ----------------------------------------------------------- */

  http.get(
    apiPath(endpoints.groupTopics(':groupId')),
    withUser<{groupId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const topics = db.topics
        .filter(topic => topic.group_id === group.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        .map(({id, name}) => ({id, name}));
      return paginate(request, topics);
    }),
  ),

  http.post(
    apiPath(endpoints.groupTopics(':groupId')),
    withUser<{groupId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'course_admin');
      if (error) return error;
      const name = ((await readJson<{name: string}>(request)).name ?? '').trim();
      if (!name) return validationError({name: ['Không được để trống.']});
      if (db.topics.some(topic => topic.group_id === group.id && topic.name === name)) {
        return topicExists();
      }
      const topic = {id: newId('t'), group_id: group.id, name};
      db.topics.push(topic);
      commit();
      return HttpResponse.json({id: topic.id, name}, {status: 201});
    }),
  ),

  http.patch(
    apiPath(endpoints.groupTopic(':groupId', ':topicId')),
    withUser<{groupId: string; topicId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'course_admin');
      if (error) return error;
      const topic = db.topics.find(t => t.id === params.topicId && t.group_id === group.id);
      if (!topic) return topicNotFound();
      const name = ((await readJson<{name: string}>(request)).name ?? '').trim();
      if (!name) return validationError({name: ['Không được để trống.']});
      if (db.topics.some(t => t.group_id === group.id && t.name === name && t.id !== topic.id)) {
        return topicExists();
      }
      topic.name = name;
      commit();
      return HttpResponse.json({id: topic.id, name});
    }),
  ),

  http.delete(
    apiPath(endpoints.groupTopic(':groupId', ':topicId')),
    withUser<{groupId: string; topicId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'course_admin');
      if (error) return error;
      const exists = db.topics.some(t => t.id === params.topicId && t.group_id === group.id);
      if (!exists) return topicNotFound();
      db.topics = db.topics.filter(t => t.id !== params.topicId);
      db.assignments.forEach(a => {
        a.topic_ids = a.topic_ids.filter(id => id !== params.topicId);
      });
      commit();
      return noContent();
    }),
  ),

  /* §8.4 Assigned courses --------------------------------------------------- */

  http.get(
    apiPath(endpoints.groupCourses(':groupId')),
    withUser<{groupId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const query = queryParams(request);
      const topic = query.get('topic');
      const courses = db.assignments
        .filter(a => a.group_id === group.id && (!topic || a.topic_ids.includes(topic)))
        .map(a => toGroupCourse(group.id, a.course_id))
        .filter((course): course is GroupCourse => course !== null)
        .filter(course => matches(query.get('search'), course.title))
        .sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      return paginate(request, courses);
    }),
  ),

  http.get(
    apiPath(endpoints.groupCourse(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const detail = toGroupCourseDetail(group.id, params.courseId);
      return detail ? HttpResponse.json(detail) : groupCourseNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.groupCourse(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'course_admin');
      if (error) return error;
      const assignment = db.assignments.find(
        a => a.group_id === group.id && a.course_id === params.courseId,
      );
      const course = db.courses.find(candidate => candidate.id === params.courseId);
      if (!assignment || !course) return groupCourseNotFound();
      const body = await readJson<{
        topic_ids?: string[];
        is_required?: boolean;
        is_sequential?: boolean;
        lessons?: {id: string; is_required: boolean}[];
      }>(request);

      const errors: Record<string, string[]> = {};
      if (body.topic_ids !== undefined && !Array.isArray(body.topic_ids)) {
        errors.topic_ids = ['Phải là một danh sách.'];
      }
      for (const field of ['is_required', 'is_sequential'] as const) {
        if (body[field] !== undefined && typeof body[field] !== 'boolean') {
          errors[field] = ['Phải là true hoặc false.'];
        }
      }
      const lessons = course.modules.flatMap(module => module.lessons);
      if (body.lessons !== undefined) {
        const isValid =
          Array.isArray(body.lessons) &&
          body.lessons.every(
            item =>
              typeof item?.id === 'string' &&
              typeof item.is_required === 'boolean' &&
              lessons.some(lesson => lesson.id === item.id),
          );
        if (!isValid) errors.lessons = ['Danh sách bài học không hợp lệ.'];
        else if (body.lessons.some(item => lessons.find(l => l.id === item.id)?.kind !== 'video')) {
          errors.lessons = ['Chỉ bài học video mới đặt được bắt buộc xem hết.'];
        }
      }
      if (Object.keys(errors).length) return validationError(errors);

      if (body.topic_ids !== undefined) {
        const groupTopicIds = new Set(
          db.topics.filter(t => t.group_id === group.id).map(t => t.id),
        );
        if (body.topic_ids.some(id => !groupTopicIds.has(id))) {
          return apiError(400, 'topic_not_in_group', 'Có topic không thuộc lớp này.');
        }
        assignment.topic_ids = [...new Set(body.topic_ids)];
      }
      // How this group takes the course: only this assignment changes, never the course or
      // the other groups. A value equal to the course's default is stored as "no override".
      const defaults = courseDefaults(course);
      for (const field of ['is_required', 'is_sequential'] as const) {
        const value = body[field];
        if (value !== undefined) assignment[field] = value === defaults[field] ? null : value;
      }
      // Same for each video's "must watch" flag.
      if (body.lessons !== undefined) {
        const overrides = {...assignment.lesson_required};
        for (const item of body.lessons) {
          const lesson = lessons.find(candidate => candidate.id === item.id);
          if (item.is_required === (lesson?.is_required ?? false)) delete overrides[item.id];
          else overrides[item.id] = item.is_required;
        }
        assignment.lesson_required = overrides;
      }
      commit();
      return HttpResponse.json(toGroupCourseDetail(group.id, assignment.course_id));
    }),
  ),
];
