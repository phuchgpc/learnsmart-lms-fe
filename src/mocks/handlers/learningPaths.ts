import {HttpResponse, http} from 'msw';
import {
  CATALOG_IMAGE_RULES,
  type CatalogLearningPath,
  type LearningPathInfoInput,
} from '@/features/admin-catalog/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, LearningPathRecord, UserRecord} from '../data/records';
import {commit, db, newId} from '../db';
import {pathCourseScope, withCatalog, withPaths} from '../lib/catalogAccess';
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
 * Learning paths (proposed catalog API §5). Master admins create, rename, delete and fill them.
 * A course admin sees in each path only the courses given to their group, and adds, removes and
 * reorders those; the path's other courses are hidden from them and keep their places.
 */

const TITLE_MAX = 200;

const pathNotFound = () =>
  apiError(404, 'learning_path_not_found', 'Không tìm thấy learning path.');

function toPath(path: LearningPathRecord, user: UserRecord): CatalogLearningPath {
  const scope = pathCourseScope(user);
  return {
    id: path.id,
    title: path.title,
    description: path.description,
    cover_url: path.cover_url,
    courses: path.course_ids
      .filter(id => !scope || scope.has(id))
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

const findPath = (pathId: string) => db.learningPaths.find(path => path.id === pathId);

function saved(path: LearningPathRecord, user: UserRecord, status = 200) {
  path.updated_at = nowIso();
  commit();
  return HttpResponse.json(toPath(path, user), {status});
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
    apiPath(endpoints.catalogLearningPaths),
    withPaths(({request, user}) => {
      const search = queryParams(request).get('search');
      return paginate(
        request,
        db.learningPaths
          .filter(path => matches(search, path.title))
          .map(path => toPath(path, user)),
      );
    }),
  ),

  http.post(
    apiPath(endpoints.catalogLearningPaths),
    withCatalog(async ({request, user}) => {
      const result = readInfo(await readJson<LearningPathInfoInput>(request), false);
      if (result.error) return result.error;
      const path: LearningPathRecord = {
        id: newId('lp'),
        title: result.info.title as string,
        description: result.info.description ?? '',
        cover_url: null,
        course_ids: [],
        updated_at: nowIso(),
      };
      db.learningPaths.push(path);
      return saved(path, user, 201);
    }),
  ),

  http.get(
    apiPath(endpoints.catalogLearningPath(':pathId')),
    withPaths<{pathId: string}>(({params, user}) => {
      const path = findPath(params.pathId);
      return path ? HttpResponse.json(toPath(path, user)) : pathNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.catalogLearningPath(':pathId')),
    withCatalog<{pathId: string}>(async ({request, params, user}) => {
      const path = findPath(params.pathId);
      if (!path) return pathNotFound();
      const result = readInfo(await readJson<LearningPathInfoInput>(request), true);
      if (result.error) return result.error;
      Object.assign(path, result.info);
      return saved(path, user);
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogLearningPath(':pathId')),
    withCatalog<{pathId: string}>(({params}) => {
      const path = findPath(params.pathId);
      if (!path) return pathNotFound();
      db.learningPaths = db.learningPaths.filter(candidate => candidate !== path);
      commit();
      return noContent();
    }),
  ),

  http.put(
    apiPath(endpoints.catalogLearningPathCourses(':pathId')),
    withPaths<{pathId: string}>(async ({request, params, user}) => {
      const path = findPath(params.pathId);
      if (!path) return pathNotFound();
      const {course_ids: courseIds} = await readJson<{course_ids: string[]}>(request);
      if (!Array.isArray(courseIds) || courseIds.some(id => typeof id !== 'string')) {
        return validationError({course_ids: ['Danh sách khoá học không hợp lệ.']});
      }
      const ids = [...new Set(courseIds)];
      if (ids.some(id => !db.courses.some(course => course.id === id))) {
        return validationError({course_ids: ['Có khoá học không tồn tại.']});
      }
      // A course admin works within the courses given to their group, both ways.
      const scope = pathCourseScope(user);
      if (!scope) {
        path.course_ids = ids;
        return saved(path, user);
      }
      // A course admin sends the path as they see it (their group's courses only).
      if (ids.some(id => !scope.has(id))) {
        return validationError({
          course_ids: ['Chỉ thêm được khoá học đã giao cho lớp của bạn.'],
        });
      }
      // Their courses fill the places theirs held, in the new order; hidden courses stay put,
      // and any extra course goes at the end.
      const queue = [...ids];
      const merged = path.course_ids.flatMap(id => {
        if (!scope.has(id)) return [id];
        const next = queue.shift();
        return next ? [next] : [];
      });
      path.course_ids = [...merged, ...queue];
      return saved(path, user);
    }),
  ),

  http.post(
    apiPath(endpoints.catalogLearningPathCover(':pathId')),
    withCatalog<{pathId: string}>(async ({request, params, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const path = findPath(params.pathId);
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
      return saved(path, user);
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogLearningPathCover(':pathId')),
    withCatalog<{pathId: string}>(({params}) => {
      const path = findPath(params.pathId);
      if (!path) return pathNotFound();
      path.cover_url = null;
      path.updated_at = nowIso();
      commit();
      return noContent();
    }),
  ),
];
