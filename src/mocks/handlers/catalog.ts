import {HttpResponse, http} from 'msw';
import {
  CATALOG_IMAGE_RULES,
  COURSE_STATUSES,
  type CatalogCourse,
  type CatalogCourseSummary,
  type CatalogLesson,
  type CourseStatus,
  type CourseStructureInput,
  type GroupOption,
  type LessonPatch,
  type CourseInfoInput,
  type NewLessonInput,
} from '@/features/admin-catalog/model/types';
import type {LessonKind} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, GroupRecord, LessonRecord, UserRecord} from '../data/records';
import {commit, db, findUser, newId} from '../db';
import {
  findScormPackage,
  findVideo,
  scormPackageOf,
  toScormPackage,
  toVideoAsset,
  videoOf,
} from '../lib/assets';
import {
  findManageableCourse,
  locateLesson,
  locateModule,
  manageableCourses,
  withCatalog,
} from '../lib/catalogAccess';
import {readSurvey} from '../lib/catalogSurvey';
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
import {clearLessonOverrides} from '../lib/courseSettings';

/**
 * Catalog management (proposed: docs/catalog-api-de-xuat.md): courses, their modules and
 * lessons, ordering, publishing, and giving courses to groups. Master admins only.
 */

const LESSON_KINDS: readonly LessonKind[] = ['video', 'scorm', 'survey'];
const TITLE_MAX = 200;

const courseNotFound = () => apiError(404, 'course_not_found', 'Không tìm thấy khoá học.');
const moduleNotFound = () => apiError(404, 'module_not_found', 'Không tìm thấy chương.');
const lessonNotFound = () => apiError(404, 'lesson_not_found', 'Không tìm thấy bài học.');

const statusOf = (course: CourseRecord): CourseStatus =>
  course.published_at ? 'published' : 'draft';
const lessonsOf = (course: CourseRecord) => course.modules.flatMap(module => module.lessons);
const byName = (a: string, b: string) => a.localeCompare(b, 'vi');

/** Groups the course is given to. */
const assignedGroups = (courseId: string) =>
  db.groups.filter(group =>
    db.assignments.some(a => a.course_id === courseId && a.group_id === group.id),
  );

function toGroupOption(group: GroupRecord): GroupOption {
  const admin = group.course_admin_id ? findUser(group.course_admin_id) : undefined;
  return {
    id: group.id,
    name: group.name,
    course_admin: admin ? {id: admin.id, full_name: admin.full_name} : null,
  };
}

export function toCourseSummary(course: CourseRecord): CatalogCourseSummary {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnail_url: course.thumbnail_url,
    status: statusOf(course),
    module_count: course.modules.length,
    lesson_count: lessonsOf(course).length,
    group_count: new Set(db.assignments.filter(a => a.course_id === course.id).map(a => a.group_id))
      .size,
    is_required: course.is_required ?? false,
    is_sequential: course.is_sequential ?? false,
    admins: assignedGroups(course.id)
      .map(group => (group.course_admin_id ? findUser(group.course_admin_id) : undefined))
      .filter((user): user is UserRecord => Boolean(user))
      .map(user => ({id: user.id, full_name: user.full_name}))
      .sort((a, b) => byName(a.full_name, b.full_name)),
    updated_at: course.updated_at,
  };
}

function toLesson(lesson: LessonRecord): CatalogLesson {
  const video = videoOf(lesson);
  const pkg = scormPackageOf(lesson);
  return {
    id: lesson.id,
    title: lesson.title,
    kind: lesson.kind,
    order: lesson.order,
    is_required: lesson.is_required ?? false,
    video: video ? toVideoAsset(video) : null,
    scorm_package: pkg ? toScormPackage(pkg) : null,
    survey: lesson.survey
      ? {
          ...lesson.survey,
          response_count: db.surveyResponses.filter(r => r.lesson_id === lesson.id).length,
        }
      : null,
  };
}

function toCourse(course: CourseRecord): CatalogCourse {
  return {
    ...toCourseSummary(course),
    groups: assignedGroups(course.id)
      .map(toGroupOption)
      .sort((a, b) => byName(a.name, b.name)),
    modules: course.modules.map(module => ({
      id: module.id,
      title: module.title,
      order: module.order,
      lessons: module.lessons.map(toLesson),
    })),
  };
}

function changed(course: CourseRecord) {
  course.modules.forEach((module, moduleIndex) => {
    module.order = moduleIndex + 1;
    module.lessons.forEach((lesson, lessonIndex) => {
      lesson.order = lessonIndex + 1;
    });
  });
  course.updated_at = nowIso();
  commit();
}

/** A trimmed title, or the field error. */
function readTitle(
  value: unknown,
): {title: string; error?: never} | {title?: never; error: string} {
  const title = typeof value === 'string' ? value.trim() : '';
  if (!title) return {error: 'Không được để trống.'};
  if (title.length > TITLE_MAX) return {error: `Tối đa ${TITLE_MAX} ký tự.`};
  return {title};
}

/** Learner data of removed lessons goes with them. */
function forgetLessons(lessonIds: Set<string>) {
  db.lessonProgress = db.lessonProgress.filter(p => !lessonIds.has(p.lesson_id));
  db.surveyResponses = db.surveyResponses.filter(r => !lessonIds.has(r.lesson_id));
  db.scormAttempts = db.scormAttempts.filter(a => !lessonIds.has(a.lesson_id));
}

/** Why a lesson is not ready for learners (same rules as the SPA's lessonIssue). */
export function lessonProblem(lesson: LessonRecord): string | null {
  if (lesson.kind === 'video') {
    const video = videoOf(lesson);
    if (!video) return 'Chưa có video.';
    if (video.state === 'failed') return 'Video xử lý lỗi.';
    return video.state === 'ready' ? null : 'Video chưa xử lý xong.';
  }
  if (lesson.kind === 'scorm') {
    const pkg = scormPackageOf(lesson);
    if (!pkg) return 'Chưa có gói SCORM.';
    if (pkg.state === 'invalid') return 'Gói SCORM không hợp lệ.';
    return pkg.state === 'ready' ? null : 'Gói SCORM chưa kiểm tra xong.';
  }
  return lesson.survey?.questions.length ? null : 'Khảo sát chưa có câu hỏi.';
}

/** Uploads to attach, checked against the lesson kind. Field errors keyed like the API. */
function readContent(kind: LessonKind, body: Partial<LessonPatch>, existing?: LessonRecord) {
  const errors: Record<string, string[]> = {};
  const content: Pick<LessonRecord, 'video_id' | 'scorm_package_id' | 'survey' | 'is_required'> =
    {};

  if (body.video_id !== undefined) {
    const video = findVideo(body.video_id);
    if (kind !== 'video') errors.video_id = ['Chỉ bài học video mới gắn được video.'];
    else if (!video) errors.video_id = ['Không tìm thấy video.'];
    else if (video.state === 'uploading') errors.video_id = ['Video chưa tải lên xong.'];
    else content.video_id = video.id;
  }
  if (body.scorm_package_id !== undefined) {
    const pkg = findScormPackage(body.scorm_package_id);
    if (kind !== 'scorm') errors.scorm_package_id = ['Chỉ bài học SCORM mới gắn được gói.'];
    else if (!pkg) {
      errors.scorm_package_id = ['Không tìm thấy gói SCORM.'];
    } else if (pkg.state === 'uploading') {
      errors.scorm_package_id = ['Gói SCORM chưa tải lên xong.'];
    } else content.scorm_package_id = pkg.id;
  }
  if (typeof body.is_required === 'boolean') content.is_required = body.is_required;
  if (body.is_required !== undefined && typeof body.is_required !== 'boolean') {
    errors.is_required = ['Phải là true hoặc false.'];
  } else if (body.is_required && kind !== 'video') {
    errors.is_required = ['Chỉ bài học video mới đặt được bắt buộc.'];
  }
  if (Object.keys(errors).length) return {error: validationError(errors)};

  if (kind === 'survey' && (body.survey !== undefined || !existing)) {
    const isLocked =
      Boolean(existing) && db.surveyResponses.some(r => r.lesson_id === existing?.id);
    const result = readSurvey(
      body.survey ?? {description: '', questions: []},
      existing?.survey,
      isLocked,
    );
    if (result.error) return {error: result.error};
    content.survey = result.survey;
  } else if (body.survey !== undefined) {
    return {error: validationError({survey: ['Chỉ bài khảo sát mới có câu hỏi.']})};
  }
  return {content};
}

async function readImage(request: Request) {
  const image = (await request.formData()).get('image');
  if (!(image instanceof File)) return {error: validationError({image: ['Chưa chọn ảnh.']})};
  if (!(CATALOG_IMAGE_RULES.accept as readonly string[]).includes(image.type)) {
    return {error: validationError({image: ['Chỉ nhận ảnh JPEG, PNG hoặc WebP.']})};
  }
  if (image.size > CATALOG_IMAGE_RULES.maxBytes) {
    return {error: validationError({image: ['Ảnh vượt quá 50 MB.']})};
  }
  return {url: URL.createObjectURL(image)};
}

export const catalogHandlers = [
  /* Courses ---------------------------------------------------------------- */

  http.get(
    apiPath(endpoints.catalogCourses),
    withCatalog(({request, user}) => {
      const query = queryParams(request);
      const status = query.get('status');
      if (status && !COURSE_STATUSES.includes(status as CourseStatus)) {
        return validationError({status: ['Trạng thái không hợp lệ.']});
      }
      const courses = manageableCourses(user)
        .filter(course => matches(query.get('search'), course.title))
        .filter(course => !status || statusOf(course) === status)
        .sort((a, b) => byName(a.title, b.title))
        .map(toCourseSummary);
      return paginate(request, courses);
    }),
  ),

  http.post(
    apiPath(endpoints.catalogCourses),
    withCatalog(async ({request}) => {
      const body = await readJson<Partial<CourseInfoInput>>(request);
      const title = readTitle(body.title);
      if (title.error !== undefined) return validationError({title: [title.error]});
      const now = nowIso();
      const course: CourseRecord = {
        id: newId('c'),
        title: title.title,
        description: typeof body.description === 'string' ? body.description.trim() : '',
        thumbnail_url: null,
        estimated_minutes: null,
        is_required: body.is_required === true,
        is_sequential: body.is_sequential === true,
        published_at: null,
        created_at: now,
        updated_at: now,
        modules: [],
      };
      db.courses.push(course);
      // A new course belongs to no group: master admins give it to groups afterwards.
      commit();
      return HttpResponse.json(toCourse(course), {status: 201});
    }),
  ),

  http.get(
    apiPath(endpoints.catalogCourse(':courseId')),
    withCatalog<{courseId: string}>(({params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      return course ? HttpResponse.json(toCourse(course)) : courseNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.catalogCourse(':courseId')),
    withCatalog<{courseId: string}>(async ({request, params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const body = await readJson<Partial<CourseInfoInput>>(request);
      if (body.title !== undefined) {
        const title = readTitle(body.title);
        if (title.error !== undefined) return validationError({title: [title.error]});
        course.title = title.title;
      }
      if (typeof body.description === 'string') course.description = body.description.trim();
      // The master admin's default reaches every group: a group's own setting for what they
      // change is dropped, so the new value applies everywhere.
      for (const field of ['is_required', 'is_sequential'] as const) {
        const value = body[field];
        if (typeof value !== 'boolean' || value === (course[field] ?? false)) continue;
        course[field] = value;
        db.assignments.filter(a => a.course_id === course.id).forEach(a => (a[field] = null));
      }
      changed(course);
      return HttpResponse.json(toCourse(course));
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogCourse(':courseId')),
    withCatalog<{courseId: string}>(({params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const groups = toCourseSummary(course).group_count;
      if (groups > 0) {
        return apiError(
          409,
          'course_assigned',
          `Khoá học đang được giao cho ${groups} lớp. Gỡ khỏi các lớp trước khi xoá.`,
        );
      }
      forgetLessons(new Set(lessonsOf(course).map(lesson => lesson.id)));
      db.courses = db.courses.filter(candidate => candidate !== course);
      db.certificates = db.certificates.filter(c => c.course_id !== course.id);
      db.learningPaths.forEach(path => {
        path.course_ids = path.course_ids.filter(id => id !== course.id);
      });
      commit();
      return noContent();
    }),
  ),

  http.get(
    apiPath(endpoints.catalogGroups),
    withCatalog(({request}) =>
      paginate(
        request,
        db.groups.map(toGroupOption).sort((a, b) => byName(a.name, b.name)),
      ),
    ),
  ),

  http.put(
    apiPath(endpoints.catalogCourseGroups(':courseId')),
    withCatalog<{courseId: string}>(async ({request, params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const {group_ids: groupIds} = await readJson<{group_ids: unknown}>(request);
      if (!Array.isArray(groupIds) || groupIds.some(id => typeof id !== 'string')) {
        return validationError({group_ids: ['Danh sách lớp không hợp lệ.']});
      }
      const ids = [...new Set(groupIds as string[])];
      if (ids.some(id => !db.groups.some(group => group.id === id))) {
        return validationError({group_ids: ['Có lớp không tồn tại.']});
      }
      // Groups that already have the course keep their topics and settings; new ones start from
      // the course's defaults; the rest lose it.
      db.assignments = [
        ...db.assignments.filter(a => a.course_id !== course.id || ids.includes(a.group_id)),
        ...ids
          .filter(id => !db.assignments.some(a => a.course_id === course.id && a.group_id === id))
          .map(id => ({
            group_id: id,
            course_id: course.id,
            assigned_at: nowIso(),
            topic_ids: [],
            is_required: null,
            is_sequential: null,
          })),
      ];
      commit();
      return HttpResponse.json(toCourse(course));
    }),
  ),

  http.post(
    apiPath(endpoints.catalogCourseThumbnail(':courseId')),
    withCatalog<{courseId: string}>(async ({request, params, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const image = await readImage(request);
      if (image.error) return image.error;
      course.thumbnail_url = image.url;
      changed(course);
      return HttpResponse.json(toCourse(course));
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogCourseThumbnail(':courseId')),
    withCatalog<{courseId: string}>(({params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      course.thumbnail_url = null;
      changed(course);
      return noContent();
    }),
  ),

  http.post(
    apiPath(endpoints.catalogCoursePublish(':courseId')),
    withCatalog<{courseId: string}>(({params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const lessons = lessonsOf(course);
      const errors: Record<string, string[]> = {};
      if (lessons.length === 0) errors.course = ['Khoá học chưa có bài học nào.'];
      lessons.forEach(lesson => {
        const problem = lessonProblem(lesson);
        if (problem) errors[lesson.id] = [problem];
      });
      if (Object.keys(errors).length) {
        return apiError(
          409,
          'course_not_ready',
          'Khoá học chưa sẵn sàng: mọi bài học cần có nội dung đã xử lý xong.',
          errors,
        );
      }
      course.published_at ??= nowIso();
      changed(course);
      return HttpResponse.json(toCourse(course));
    }),
  ),

  http.post(
    apiPath(endpoints.catalogCourseUnpublish(':courseId')),
    withCatalog<{courseId: string}>(({params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      course.published_at = null;
      changed(course);
      return HttpResponse.json(toCourse(course));
    }),
  ),

  http.put(
    apiPath(endpoints.catalogCourseStructure(':courseId')),
    withCatalog<{courseId: string}>(async ({request, params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const {modules} = await readJson<CourseStructureInput>(request);
      const modulesById = new Map(course.modules.map(module => [module.id, module]));
      const lessonsById = new Map(lessonsOf(course).map(lesson => [lesson.id, lesson]));
      const sentModules = Array.isArray(modules) ? modules : [];
      const sentLessons = sentModules.flatMap(module =>
        Array.isArray(module?.lesson_ids) ? module.lesson_ids : [],
      );
      const isSamePlan =
        sentModules.length === modulesById.size &&
        new Set(sentModules.map(module => module?.id)).size === modulesById.size &&
        sentModules.every(module => modulesById.has(module?.id)) &&
        sentLessons.length === lessonsById.size &&
        new Set(sentLessons).size === lessonsById.size &&
        sentLessons.every(id => lessonsById.has(id));
      if (!isSamePlan) {
        return apiError(
          409,
          'structure_outdated',
          'Nội dung khoá học vừa thay đổi ở nơi khác. Hãy tải lại trang rồi sắp xếp lại.',
        );
      }
      course.modules = sentModules.map(({id, lesson_ids}) => ({
        ...(modulesById.get(id) as CourseRecord['modules'][number]),
        lessons: lesson_ids.map(lessonId => lessonsById.get(lessonId) as LessonRecord),
      }));
      changed(course);
      return HttpResponse.json(toCourse(course));
    }),
  ),

  /* Modules ---------------------------------------------------------------- */

  http.post(
    apiPath(endpoints.catalogCourseModules(':courseId')),
    withCatalog<{courseId: string}>(async ({request, params, user}) => {
      const course = findManageableCourse(user, params.courseId);
      if (!course) return courseNotFound();
      const title = readTitle((await readJson<{title: string}>(request)).title);
      if (title.error !== undefined) return validationError({title: [title.error]});
      const module = {id: newId('m'), title: title.title, order: 0, lessons: []};
      course.modules.push(module);
      changed(course);
      const saved = toCourse(course).modules.find(candidate => candidate.id === module.id);
      return HttpResponse.json(saved, {status: 201});
    }),
  ),

  http.patch(
    apiPath(endpoints.catalogModule(':moduleId')),
    withCatalog<{moduleId: string}>(async ({request, params, user}) => {
      const found = locateModule(user, params.moduleId);
      if (!found) return moduleNotFound();
      const title = readTitle((await readJson<{title: string}>(request)).title);
      if (title.error !== undefined) return validationError({title: [title.error]});
      found.module.title = title.title;
      changed(found.course);
      return HttpResponse.json(
        toCourse(found.course).modules.find(module => module.id === found.module.id),
      );
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogModule(':moduleId')),
    withCatalog<{moduleId: string}>(({params, user}) => {
      const found = locateModule(user, params.moduleId);
      if (!found) return moduleNotFound();
      forgetLessons(new Set(found.module.lessons.map(lesson => lesson.id)));
      found.course.modules = found.course.modules.filter(module => module !== found.module);
      changed(found.course);
      return noContent();
    }),
  ),

  /* Lessons ---------------------------------------------------------------- */

  http.post(
    apiPath(endpoints.catalogModuleLessons(':moduleId')),
    withCatalog<{moduleId: string}>(async ({request, params, user}) => {
      const found = locateModule(user, params.moduleId);
      if (!found) return moduleNotFound();
      const body = await readJson<NewLessonInput>(request);
      const title = readTitle(body.title);
      const kind = LESSON_KINDS.includes(body.kind as LessonKind)
        ? (body.kind as LessonKind)
        : null;
      if (title.error !== undefined || !kind) {
        return validationError({
          ...(title.error ? {title: [title.error]} : {}),
          ...(!kind ? {kind: ['Loại bài học không hợp lệ.']} : {}),
        });
      }
      const result = readContent(kind, body);
      if (result.error) return result.error;
      const lesson: LessonRecord = {
        id: newId('l'),
        title: title.title as string,
        kind,
        order: 0,
        ...result.content,
      };
      found.module.lessons.push(lesson);
      changed(found.course);
      return HttpResponse.json(toLesson(lesson), {status: 201});
    }),
  ),

  http.patch(
    apiPath(endpoints.catalogLesson(':lessonId')),
    withCatalog<{lessonId: string}>(async ({request, params, user}) => {
      const found = locateLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      const body = await readJson<LessonPatch>(request);
      let title: string | undefined;
      if (body.title !== undefined) {
        const checked = readTitle(body.title);
        if (checked.error !== undefined) return validationError({title: [checked.error]});
        title = checked.title;
      }
      const result = readContent(found.lesson.kind, body, found.lesson);
      if (result.error) return result.error;
      // The master admin's default reaches every group, as for the course's settings.
      if (
        typeof body.is_required === 'boolean' &&
        body.is_required !== (found.lesson.is_required ?? false)
      ) {
        clearLessonOverrides(found.course.id, found.lesson.id);
      }
      Object.assign(found.lesson, result.content, title ? {title} : {});
      changed(found.course);
      return HttpResponse.json(toLesson(found.lesson));
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogLesson(':lessonId')),
    withCatalog<{lessonId: string}>(({params, user}) => {
      const found = locateLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      forgetLessons(new Set([found.lesson.id]));
      found.module.lessons = found.module.lessons.filter(lesson => lesson !== found.lesson);
      changed(found.course);
      return noContent();
    }),
  ),
];
