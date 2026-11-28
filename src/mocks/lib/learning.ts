import type {LearningStatus} from '@/shared/model/learningStatus';
import type {CourseRecord, LessonProgressRecord, LessonRecord, UserRecord} from '../data/records';
import {activeGroupIds, db, rolesOf} from '../db';

/** Learner-side queries shared by the course and lesson handlers. */

export const isLearner = (user: UserRecord) => rolesOf(user).includes('learner');

/** Courses assigned to the user's active groups, optionally narrowed to one group / topic. */
export function visibleCourses(user: UserRecord, groupId?: string | null, topicId?: string | null) {
  const groupIds = activeGroupIds(user.id).filter(id => !groupId || id === groupId);
  const courseIds = new Set(
    db.assignments
      .filter(a => groupIds.includes(a.group_id) && (!topicId || a.topic_ids.includes(topicId)))
      .map(a => a.course_id),
  );
  return db.courses.filter(course => courseIds.has(course.id));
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
  };
  db.lessonProgress.push(created);
  return created;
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
