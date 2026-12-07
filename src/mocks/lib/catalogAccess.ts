import type {PathParams} from 'msw';
import type {
  CourseRecord,
  GroupRecord,
  LessonRecord,
  ModuleRecord,
  UserRecord,
} from '../data/records';
import {db, isCourseAdminOf} from '../db';
import {permissionDenied} from './http';
import {withUser, type UserResolver} from './session';

/**
 * Who may do what with the catalog (proposed catalog API, SAD 5.7): course content — courses,
 * modules, lessons, uploads, the resource library — is for master admins only. A group's course
 * admin sets how their group takes a course (groups API) and owns their group's learning paths
 * (`withPaths`): info, cover and the group's courses in them.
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

type CourseAdminResolver<Params extends PathParams> = (
  info: Parameters<UserResolver<Params>>[0] & {group: GroupRecord},
) => ReturnType<UserResolver<Params>>;

/** Learning paths: the course admin of a group, for that group's paths (403 for anyone else). */
export function withPaths<Params extends PathParams = PathParams>(
  resolver: CourseAdminResolver<Params>,
) {
  return withUser<Params>(info => {
    const group = courseAdminGroupOf(info.user);
    return group
      ? resolver({...info, group})
      : permissionDenied('Chỉ quản trị viên khoá học của lớp mới quản lý được learning path.');
  });
}

/** The one group the user is course admin of, if any. */
export function courseAdminGroupOf(user: UserRecord) {
  return db.groups.find(group => isCourseAdminOf(group, user.id));
}

/** Ids of the courses given to a group: the only ones its learning paths may hold. */
export function groupCourseIds(groupId: string): Set<string> {
  return new Set(db.assignments.filter(a => a.group_id === groupId).map(a => a.course_id));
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
