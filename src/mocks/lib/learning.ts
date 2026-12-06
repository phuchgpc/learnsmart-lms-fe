import type {LearningStatus} from '@/shared/model/learningStatus';
import type {
  CertificateRecord,
  CourseRecord,
  CourseSettingsRecord,
  GroupRecord,
  LessonProgressRecord,
  LessonRecord,
  UserRecord,
} from '../data/records';
import {activeGroupIds, db, rolesOf} from '../db';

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

/** Course progress = share of completed required lessons; started as soon as any lesson is. */
export function courseProgressOf(
  userId: string,
  course: CourseRecord,
  optionalLessonIds: ReadonlySet<string> = new Set(),
): {status: LearningStatus; percent: number} {
  const lessons = course.modules.flatMap(m => m.lessons);
  const required = lessons.filter(lesson => !optionalLessonIds.has(lesson.id));
  const counted = required.length > 0 ? required : lessons;
  const statuses = counted.map(l => lessonStatusOf(userId, l.id));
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

/* Group rules (learning mode, optional lessons) ---------------------------------------- */

/** The group's rules for a course; free with every lesson required when never set. */
export function settingsOf(groupId: string, courseId: string): CourseSettingsRecord {
  return (
    db.courseSettings.find(row => row.group_id === groupId && row.course_id === courseId) ?? {
      group_id: groupId,
      course_id: courseId,
      learning_mode: 'free',
      optional_lesson_ids: [],
    }
  );
}

/**
 * The group whose rules apply to a learner's course: the requested one when it grants the
 * course, else the first of the learner's groups that does.
 */
export function ruleGroupOf(
  user: UserRecord,
  courseId: string,
  groupId?: string | null,
): GroupRecord | undefined {
  const groups = activeGroupIds(user.id)
    .map(id => db.groups.find(group => group.id === id))
    .filter((group): group is GroupRecord => Boolean(group))
    .filter(group => db.assignments.some(a => a.group_id === group.id && a.course_id === courseId));
  return groups.find(group => group.id === groupId) ?? groups[0];
}

/** Optional / locked flags of every lesson of a course for one learner under a group's rules. */
export function lessonFlagsOf(
  userId: string,
  course: CourseRecord,
  settings: CourseSettingsRecord,
): Map<string, {is_optional: boolean; is_locked: boolean}> {
  const optional = new Set(settings.optional_lesson_ids);
  const flags = new Map<string, {is_optional: boolean; is_locked: boolean}>();
  let isBlocked = false;
  const modules = [...course.modules].sort((a, b) => a.order - b.order);
  for (const module of modules) {
    for (const lesson of [...module.lessons].sort((a, b) => a.order - b.order)) {
      const isOptional = optional.has(lesson.id);
      flags.set(lesson.id, {
        is_optional: isOptional,
        is_locked: settings.learning_mode === 'sequential' && !isOptional && isBlocked,
      });
      if (!isOptional && lessonStatusOf(userId, lesson.id) !== 'completed') isBlocked = true;
    }
  }
  return flags;
}
