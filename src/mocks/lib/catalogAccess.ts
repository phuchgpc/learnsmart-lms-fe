import type {PathParams} from 'msw';
import type {CourseRecord, LessonRecord, ModuleRecord, UserRecord} from '../data/records';
import {db, isCourseAdminOf} from '../db';
import {permissionDenied} from './http';
import {withUser, type UserResolver} from './session';

/**
 * Who may do what with the catalog (proposed catalog API, SAD 5.7): course content — courses,
 * modules, lessons, uploads, the resource library, learning path info — is for master admins only.
 * A group's course admin sets how their group takes a course (groups API) and reorders / adds
 * the courses given to their group in learning paths (`withPaths`).
 */

/** Master admins only (403 for everyone else). */
export function withCatalog<Params extends PathParams = PathParams>(
  resolver: UserResolver<Params>,
) {
  return withUser<Params>(info =>
    info.user.is_master_admin
      ? resolver(info)
      : permissionDenied('Chỉ master admin mới quản lý được nội dung khoá học.'),
  );
}

/** Learning paths: master admins, and course admins within their group's courses. */
export function withPaths<Params extends PathParams = PathParams>(resolver: UserResolver<Params>) {
  return withUser<Params>(info =>
    info.user.is_master_admin || courseAdminGroupOf(info.user)
      ? resolver(info)
      : permissionDenied('Chỉ master admin hoặc admin khoá học mới sửa được learning path.'),
  );
}

/** The one group the user is course admin of, if any. */
export function courseAdminGroupOf(user: UserRecord) {
  return db.groups.find(group => isCourseAdminOf(group, user.id));
}

/**
 * Ids of the courses the user may place in learning paths: null = every course (master
 * admins), else the courses given to their group.
 */
export function pathCourseScope(user: UserRecord): Set<string> | null {
  if (user.is_master_admin) return null;
  const group = courseAdminGroupOf(user);
  return new Set(
    db.assignments.filter(a => a.group_id === group?.id).map(assignment => assignment.course_id),
  );
}

export function manageableCourses(user: UserRecord): CourseRecord[] {
  return user.is_master_admin ? db.courses : [];
}

export function findManageableCourse(user: UserRecord, courseId: string) {
  return manageableCourses(user).find(course => course.id === courseId);
}

export function locateModule(
  user: UserRecord,
  moduleId: string,
): {course: CourseRecord; module: ModuleRecord} | null {
  for (const course of manageableCourses(user)) {
    const module = course.modules.find(candidate => candidate.id === moduleId);
    if (module) return {course, module};
  }
  return null;
}

export function locateLesson(
  user: UserRecord,
  lessonId: string,
): {course: CourseRecord; module: ModuleRecord; lesson: LessonRecord} | null {
  for (const course of manageableCourses(user)) {
    for (const module of course.modules) {
      const lesson = module.lessons.find(candidate => candidate.id === lessonId);
      if (lesson) return {course, module, lesson};
    }
  }
  return null;
}

/** Deleting an upload: the uploader or a master admin (only master admins upload now). */
export const canDeleteUpload = (user: UserRecord, upload: {uploaded_by: string}) =>
  Boolean(user.is_master_admin) || upload.uploaded_by === user.id;

/** Lessons (any course) showing this upload. */
export function lessonsUsing(uploadId: string): {course: CourseRecord; lesson: LessonRecord}[] {
  return db.courses.flatMap(course =>
    course.modules.flatMap(module =>
      module.lessons
        .filter(lesson =>
          lesson.kind === 'video'
            ? lesson.video_id === uploadId
            : lesson.kind === 'scorm' && lesson.scorm_package_id === uploadId,
        )
        .map(lesson => ({course, lesson})),
    ),
  );
}
