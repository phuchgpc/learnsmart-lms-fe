import type {AssignmentRecord, LessonRecord, UserRecord} from '../data/records';
import {activeGroupIds, db} from '../db';

/**
 * How a group takes a course. It lives on the assignment only and is set by the group's
 * course admin; the course itself carries no default (the master admin only gives courses).
 */
export interface CourseSettings {
  is_required: boolean;
  is_sequential: boolean;
}

/** What a new assignment starts with: optional, free order, no video locked. */
export const newAssignmentSettings = (): Pick<
  AssignmentRecord,
  'is_required' | 'is_sequential' | 'lesson_required'
> => ({is_required: false, is_sequential: false, lesson_required: {}});

const learnerAssignments = (userId: string, courseId: string, groupId?: string | null) => {
  const groupIds = activeGroupIds(userId).filter(id => !groupId || id === groupId);
  return db.assignments.filter(a => a.course_id === courseId && groupIds.includes(a.group_id));
};

/**
 * What a learner gets for a course: that group's settings when one is asked for, else the
 * strictest across the groups they take it from (required / in order if any group says so).
 */
export function learnerSettings(
  user: UserRecord,
  courseId: string,
  groupId?: string | null,
): CourseSettings {
  const assignments = learnerAssignments(user.id, courseId, groupId);
  return {
    is_required: assignments.some(a => a.is_required),
    is_sequential: assignments.some(a => a.is_sequential),
  };
}

/** A video lesson's "must watch" flag in one group. */
export function lessonRequiredIn(assignment: AssignmentRecord, lesson: LessonRecord): boolean {
  return lesson.kind === 'video' && assignment.lesson_required[lesson.id] === true;
}

/** What a learner gets for a lesson: required if any group they take the course from says so. */
export function learnerLessonRequired(
  userId: string,
  courseId: string,
  lesson: LessonRecord,
): boolean {
  return learnerAssignments(userId, courseId).some(a => lessonRequiredIn(a, lesson));
}
