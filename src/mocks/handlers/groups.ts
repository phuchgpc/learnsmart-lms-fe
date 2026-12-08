import {HttpResponse, http} from 'msw';
import {GROUP_COVER_RULES, type Group, type GroupCourse} from '@/features/admin-groups/model/types';
import {GROUP_COVER_PRESETS, groupCoverUrl} from '@/shared/config/groupCovers';
import {endpoints} from '@/lib/api/endpoints';
import type {GroupRecord, UserRecord} from '../data/records';
import {canSeeGroup, commit, db, isCourseAdminOf, isGroupAdminOf, newId, seatsUsed} from '../db';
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
    topics: db.topics
      .filter(topic => assignment.topic_ids.includes(topic.id))
      .map(({id, name}) => ({id, name})),
    assigned_at: assignment.assigned_at,
  };
}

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
      const {group, error} = resolveGroup(params.groupId, user, 'courses');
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
      const {group, error} = resolveGroup(params.groupId, user, 'courses');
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
      const {group, error} = resolveGroup(params.groupId, user, 'courses');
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
      const {group, error} = resolveGroup(params.groupId, user, 'oversee');
      if (error) return error;
      const query = queryParams(request);
      const topic = query.get('topic');
      const courses = db.assignments
        .filter(a => a.group_id === group.id && (!topic || a.topic_ids.includes(topic)))
        .map(a => toGroupCourse(group.id, a.course_id))
        .filter((course): course is GroupCourse => course !== null)
        .filter(course => matches(query.get('search'), course.title))
        // Course staff see the published courses only.
        .filter(course => group.admin_id === user.id || course.published_at !== null)
        .sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      return paginate(request, courses);
    }),
  ),

  http.patch(
    apiPath(endpoints.groupCourse(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'courses');
      if (error) return error;
      const assignment = db.assignments.find(
        a => a.group_id === group.id && a.course_id === params.courseId,
      );
      if (!assignment) {
        return apiError(404, 'group_course_not_found', 'Khoá học chưa được gán cho nhóm.');
      }
      const {topic_ids: topicIds} = await readJson<{topic_ids: string[]}>(request);
      if (!Array.isArray(topicIds)) return validationError({topic_ids: ['Phải là một danh sách.']});
      const groupTopicIds = new Set(db.topics.filter(t => t.group_id === group.id).map(t => t.id));
      if (topicIds.some(id => !groupTopicIds.has(id))) {
        return apiError(400, 'topic_not_in_group', 'Có topic không thuộc nhóm này.');
      }
      assignment.topic_ids = [...new Set(topicIds)];
      commit();
      return HttpResponse.json(toGroupCourse(group.id, assignment.course_id));
    }),
  ),
];
