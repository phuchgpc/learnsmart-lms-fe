import type {LearningStatus} from '@/shared/model/learningStatus';
import type {
  CertificateRecord,
  CourseRecord,
  LessonProgressRecord,
  LessonRecord,
  UserRecord,
} from '../data/records';
import {lockedLessonIds} from '@/features/learner/model/access';
import {activeGroupIds, db, rolesOf} from '../db';
import {learnerSettings} from './courseSettings';
import {apiError} from './http';

/** Learner-side queries shared by the course and lesson handlers. */

export const isLearner = (user: UserRecord) => rolesOf(user).includes('learner');

/**
 * Published courses assigned to the user's active groups, optionally narrowed to one group /
 * topic. Drafts stay hidden even when assigned.
 */
export function visibleCourses(user: UserRecord, groupId?: string | null, topicId?: string | null) {
  const groupIds = activeGroupIds(user.id).filter(id => !groupId || id === groupId);
  const courseIds = new Set(
    db.assignments
      .filter(a => groupIds.includes(a.group_id) && (!topicId || a.topic_ids.includes(topicId)))
      .map(a => a.course_id),
  );
  return db.courses.filter(course => course.published_at && courseIds.has(course.id));
}

/** A lesson the user may open, with its course. */
export function findVisibleLesson(
  user: UserRecord,
  lessonId: string,
): {course: CourseRecord; lesson: LessonRecord} | null {
  for (const course of visibleCourses(user)) {
    for (const module of course.modules) {
      const lesson = module.lessons.find(candidate => candidate.id === lessonId);
      if (lesson) return {course, lesson};
    }
  }
  return null;
}

export function lessonProgressOf(userId: string, lessonId: string) {
  return db.lessonProgress.find(p => p.user_id === userId && p.lesson_id === lessonId);
}

/** The progress record, created (not started) on first use. */
export function ensureLessonProgress(userId: string, lessonId: string): LessonProgressRecord {
  const existing = lessonProgressOf(userId, lessonId);
  if (existing) return existing;
  const created: LessonProgressRecord = {
    user_id: userId,
    lesson_id: lessonId,
    status: 'not_started',
    percent: 0,
    position_seconds: 0,
    watched_seconds: 0,
    updated_at: new Date().toISOString(),
  };
  db.lessonProgress.push(created);
  return created;
}

/** Marks a learner's activity on the lesson (admin reports). */
export function touchProgress(record: LessonProgressRecord): void {
  record.updated_at = new Date().toISOString();
}

export function lessonStatusOf(userId: string, lessonId: string): LearningStatus {
  return lessonProgressOf(userId, lessonId)?.status ?? 'not_started';
}

/** Course progress = share of completed lessons; started as soon as any lesson is. */
export function courseProgressOf(
  userId: string,
  course: CourseRecord,
): {status: LearningStatus; percent: number} {
  const statuses = course.modules.flatMap(m => m.lessons).map(l => lessonStatusOf(userId, l.id));
  const completed = statuses.filter(status => status === 'completed').length;
  const percent = statuses.length ? Math.round((completed / statuses.length) * 100) : 0;
  if (statuses.length > 0 && completed === statuses.length) return {status: 'completed', percent};
  const isStarted = statuses.some(status => status !== 'not_started');
  return {status: isStarted ? 'in_progress' : 'not_started', percent};
}

export function certificateOf(userId: string, courseId: string): CertificateRecord | undefined {
  return db.certificates.find(c => c.user_id === userId && c.course_id === courseId);
}

/** Issues the course certificate the first time every lesson is completed. */
export function syncCertificate(userId: string, courseId: string): void {
  const course = db.courses.find(candidate => candidate.id === courseId);
  if (!course || certificateOf(userId, courseId)) return;
  if (courseProgressOf(userId, course).status !== 'completed') return;
  db.certificates.push({
    id: `cert-${crypto.randomUUID().slice(0, 8)}`,
    user_id: userId,
    course_id: courseId,
    issued_at: new Date().toISOString(),
  });
}

/** The course a lesson belongs to. */
export function courseOfLesson(lessonId: string): CourseRecord | undefined {
  return db.courses.find(course =>
    course.modules.some(module => module.lessons.some(lesson => lesson.id === lessonId)),
  );
}

/**
 * 403 `lesson_locked` while the lesson is still locked in a sequential course (proposed API);
 * null when the learner may open it.
 */
export function lessonLockedResponse(
  user: UserRecord,
  found: {course: CourseRecord; lesson: LessonRecord},
) {
  // A learner in several groups is held to the strictest of them (see learnerSettings).
  if (!learnerSettings(user, found.course.id).is_sequential) return null;
  const locked = lockedLessonIds({
    is_sequential: true,
    modules: found.course.modules.map(module => ({
      id: module.id,
      title: module.title,
      order: module.order,
      lessons: module.lessons.map(lesson => ({
        id: lesson.id,
        title: lesson.title,
        kind: lesson.kind,
        order: lesson.order,
        status: lessonStatusOf(user.id, lesson.id),
      })),
    })),
  });
  return locked.has(found.lesson.id)
    ? apiError(403, 'lesson_locked', 'Hãy hoàn thành bài học trước để mở bài này.')
    : null;
}
