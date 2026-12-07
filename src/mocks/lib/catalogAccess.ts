import type {PathParams} from 'msw';
import type {CourseRecord, LessonRecord, ModuleRecord, UserRecord} from '../data/records';
import {db, rolesOf} from '../db';
import {permissionDenied} from './http';
import {withUser, type UserResolver} from './session';

/**
 * Who may manage the catalog (proposed catalog API, SAD 5.7): master admins every course,
 * course admins the courses they are admin of.
 */

export const canManageCatalog = (user: UserRecord) =>
  Boolean(user.is_master_admin) || rolesOf(user).includes('course_admin');

/** Master admins and course admins only (403 for everyone else). */
export function withCatalog<Params extends PathParams = PathParams>(
  resolver: UserResolver<Params>,
) {
  return withUser<Params>(info =>
    canManageCatalog(info.user)
      ? resolver(info)
      : permissionDenied('Chỉ admin khoá học hoặc master admin mới quản lý được nội dung học.'),
  );
}

export function isCourseAdmin(user: UserRecord, courseId: string): boolean {
  return db.courseAdmins.some(row => row.user_id === user.id && row.course_id === courseId);
}

export function manageableCourses(user: UserRecord): CourseRecord[] {
  return user.is_master_admin
    ? db.courses
    : db.courses.filter(course => isCourseAdmin(user, course.id));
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

/**
 * The resource library is shared: every catalog manager sees and may attach every upload
 * (SAD 5.7 gives course admins the library without a course scope). Deleting is for the
 * uploader and master admins.
 */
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

/** Ids of the courses given to a group: the only ones its learning paths may hold. */
export function groupCourseIds(groupId: string): Set<string> {
  return new Set(db.assignments.filter(a => a.group_id === groupId).map(a => a.course_id));
}
