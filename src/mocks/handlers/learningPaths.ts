import {HttpResponse, http} from 'msw';
import {
  CATALOG_IMAGE_RULES,
  type CatalogLearningPath,
  type LearningPathInfoInput,
} from '@/features/admin-catalog/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, GroupRecord, LearningPathRecord} from '../data/records';
import {commit, db, newId} from '../db';
import {groupCourseIds} from '../lib/catalogAccess';
import {resolveGroup} from '../lib/groupAccess';
import {withUser} from '../lib/session';
import {
  apiError,
  apiPath,
  matches,
  noContent,
  nowIso,
  paginate,
  queryParams,
  readJson,
  throttled,
  validationError,
} from '../lib/http';
import {hit} from '../lib/throttle';

/**
 * Learning paths (proposed, per group: /groups/{id}/learning-paths/). Each path belongs to one
 * group; the group's admin and course staff create, rename, delete and fill it, with the courses
 * given to the group. Plain members get 403; another group's path is a 404.
 */

const TITLE_MAX = 200;

const pathNotFound = () =>
  apiError(404, 'learning_path_not_found', 'Không tìm thấy learning path.');

function toPath(path: LearningPathRecord): CatalogLearningPath {
  // A course taken from the group drops out of view (and out of the path on the next save).
  const given = groupCourseIds(path.group_id);
  return {
    id: path.id,
    title: path.title,
    description: path.description,
    cover_url: path.cover_url,
    courses: path.course_ids
      .filter(id => given.has(id))
      .map(id => db.courses.find(course => course.id === id))
      .filter((course): course is CourseRecord => Boolean(course))
      .map(course => ({
        id: course.id,
        title: course.title,
        thumbnail_url: course.thumbnail_url,
        status: course.published_at ? 'published' : 'draft',
      })),
    updated_at: path.updated_at,
  };
}

/** The group's own path, or undefined (another group's path reads as not found). */
const findPath = (group: GroupRecord, pathId: string) =>
  db.learningPaths.find(path => path.id === pathId && path.group_id === group.id);

function saved(path: LearningPathRecord, status = 200) {
  path.updated_at = nowIso();
  commit();
  return HttpResponse.json(toPath(path), {status});
}

function readInfo(body: Partial<LearningPathInfoInput>, isPartial: boolean) {
  const errors: Record<string, string[]> = {};
  const info: Partial<LearningPathInfoInput> = {};
  if (body.title !== undefined || !isPartial) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) errors.title = ['Không được để trống.'];
    else if (title.length > TITLE_MAX) errors.title = [`Tối đa ${TITLE_MAX} ký tự.`];
    else info.title = title;
  }
  if (typeof body.description === 'string') info.description = body.description.trim();
  return Object.keys(errors).length ? {error: validationError(errors)} : {info};
}

export const learningPathHandlers = [
  http.get(
    apiPath(endpoints.groupLearningPaths(':groupId')),
    withUser<{groupId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const search = queryParams(request).get('search');
      return paginate(
        request,
        db.learningPaths
          .filter(path => path.group_id === group.id && matches(search, path.title))
          .map(toPath),
      );
    }),
  ),

  http.post(
    apiPath(endpoints.groupLearningPaths(':groupId')),
    withUser<{groupId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const result = readInfo(await readJson<LearningPathInfoInput>(request), false);
      if (result.error) return result.error;
      const path: LearningPathRecord = {
        id: newId('lp'),
        group_id: group.id,
        title: result.info.title as string,
        description: result.info.description ?? '',
        cover_url: null,
        course_ids: [],
        updated_at: nowIso(),
      };
      db.learningPaths.push(path);
      return saved(path, 201);
    }),
  ),

  http.get(
    apiPath(endpoints.groupLearningPath(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const path = findPath(group, params.pathId);
      return path ? HttpResponse.json(toPath(path)) : pathNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.groupLearningPath(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const path = findPath(group, params.pathId);
      if (!path) return pathNotFound();
      const result = readInfo(await readJson<LearningPathInfoInput>(request), true);
      if (result.error) return result.error;
      Object.assign(path, result.info);
      return saved(path);
    }),
  ),

  http.delete(
    apiPath(endpoints.groupLearningPath(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const path = findPath(group, params.pathId);
      if (!path) return pathNotFound();
      db.learningPaths = db.learningPaths.filter(candidate => candidate !== path);
      commit();
      return noContent();
    }),
  ),

  http.put(
    apiPath(endpoints.groupLearningPathCourses(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const path = findPath(group, params.pathId);
      if (!path) return pathNotFound();
      const {course_ids: courseIds} = await readJson<{course_ids: string[]}>(request);
      if (!Array.isArray(courseIds) || courseIds.some(id => typeof id !== 'string')) {
        return validationError({course_ids: ['Danh sách khoá học không hợp lệ.']});
      }
      const ids = [...new Set(courseIds)];
      if (ids.some(id => !db.courses.some(course => course.id === id))) {
        return validationError({course_ids: ['Có khoá học không tồn tại.']});
      }
      const given = groupCourseIds(group.id);
      if (ids.some(id => !given.has(id))) {
        return validationError({
          course_ids: ['Chỉ thêm được khoá học đã giao cho lớp của bạn.'],
        });
      }
      path.course_ids = ids;
      return saved(path);
    }),
  ),

  http.post(
    apiPath(endpoints.groupLearningPathCover(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(async ({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const path = findPath(group, params.pathId);
      if (!path) return pathNotFound();
      const image = (await request.formData()).get('image');
      if (!(image instanceof File)) return validationError({image: ['Chưa chọn ảnh.']});
      if (!(CATALOG_IMAGE_RULES.accept as readonly string[]).includes(image.type)) {
        return validationError({image: ['Chỉ nhận ảnh JPEG, PNG hoặc WebP.']});
      }
      if (image.size > CATALOG_IMAGE_RULES.maxBytes) {
        return validationError({image: ['Ảnh vượt quá 50 MB.']});
      }
      path.cover_url = URL.createObjectURL(image);
      return saved(path);
    }),
  ),

  http.delete(
    apiPath(endpoints.groupLearningPathCover(':groupId', ':pathId')),
    withUser<{groupId: string; pathId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'staff');
      if (error) return error;
      const path = findPath(group, params.pathId);
      if (!path) return pathNotFound();
      path.cover_url = null;
      path.updated_at = nowIso();
      commit();
      return noContent();
    }),
  ),
];
