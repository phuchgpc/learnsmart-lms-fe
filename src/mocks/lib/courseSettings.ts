import type {AssignmentRecord, CourseRecord, LessonRecord, UserRecord} from '../data/records';
import {activeGroupIds, db} from '../db';

/**
 * How a group takes a course. The course carries the default (set by the master admin); a
 * group's course admin may set its own for that group only (an override on the assignment).
 */
export interface CourseSettings {
  is_required: boolean;
  is_sequential: boolean;
}

export const courseDefaults = (course: CourseRecord): CourseSettings => ({
  is_required: course.is_required ?? false,
  is_sequential: course.is_sequential ?? false,
});

/** The settings one group's learners get: its own override, else the course's default. */
export function settingsOf(assignment: AssignmentRecord, course: CourseRecord): CourseSettings {
  const defaults = courseDefaults(course);
  return {
    is_required: assignment.is_required ?? defaults.is_required,
    is_sequential: assignment.is_sequential ?? defaults.is_sequential,
  };
}

/**
 * What a learner gets for a course: that group's settings when one is asked for, else the
 * strictest across the groups they take it from (required / in order if any group says so).
 */
export function learnerSettings(
  user: UserRecord,
  course: CourseRecord,
  groupId?: string | null,
): CourseSettings {
  const groupIds = activeGroupIds(user.id).filter(id => !groupId || id === groupId);
  const assignments = db.assignments.filter(
    a => a.course_id === course.id && groupIds.includes(a.group_id),
  );
  if (assignments.length === 0) return courseDefaults(course);
  const all = assignments.map(a => settingsOf(a, course));
  return {
    is_required: all.some(s => s.is_required),
    is_sequential: all.some(s => s.is_sequential),
  };
}

/** A video lesson's "must watch" flag for one group: its own, else the lesson's default. */
export function lessonRequiredIn(assignment: AssignmentRecord, lesson: LessonRecord): boolean {
  if (lesson.kind !== 'video') return false;
  return assignment.lesson_required?.[lesson.id] ?? lesson.is_required ?? false;
}

/**
 * What a learner gets for a lesson: required if any group they take the course from says so
 * (the lesson's default when no group gives them the course).
 */
export function learnerLessonRequired(
  userId: string,
  courseId: string,
  lesson: LessonRecord,
): boolean {
  const groupIds = activeGroupIds(userId);
  const assignments = db.assignments.filter(
    a => a.course_id === courseId && groupIds.includes(a.group_id),
  );
  if (assignments.length === 0) return lesson.kind === 'video' && (lesson.is_required ?? false);
  return assignments.some(a => lessonRequiredIn(a, lesson));
}

/** The master admin changed a lesson's default: every group follows it again. */
export function clearLessonOverrides(courseId: string, lessonId: string): void {
  db.assignments
    .filter(a => a.course_id === courseId && a.lesson_required)
    .forEach(a => {
      const rest = {...a.lesson_required};
      delete rest[lessonId];
      a.lesson_required = rest;
    });
}
