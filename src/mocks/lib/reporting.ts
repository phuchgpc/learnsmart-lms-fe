import type {
  CourseProgressFields,
  GroupRef,
  ProgressCounts,
} from '@/features/admin-dashboard/model/types';
import type {LearningStatus} from '@/shared/model/learningStatus';
import type {CourseRecord, GroupRecord, LessonRecord, UserRecord} from '../data/records';
import {db, findUser} from '../db';
import {certificateOf, courseProgressOf, lessonProgressOf, lessonStatusOf} from './learning';

/**
 * Report queries (phase 3 §3). Numbers cover a group's current learners: members who are
 * not blocked, minus the group admin.
 */

export const groupRef = (group: GroupRecord): GroupRef => ({id: group.id, name: group.name});

/** Groups the user administers, by name. */
export function administeredGroups(user: UserRecord): GroupRecord[] {
  return db.groups
    .filter(group => group.admin_id === user.id)
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

export function reportLearners(group: GroupRecord): UserRecord[] {
  return db.memberships
    .filter(m => m.group_id === group.id && !m.blocked && m.user_id !== group.admin_id)
    .map(m => findUser(m.user_id))
    .filter((user): user is UserRecord => Boolean(user));
}

/** Courses assigned to the group, by title. */
export function assignedCourses(group: GroupRecord): CourseRecord[] {
  const ids = new Set(db.assignments.filter(a => a.group_id === group.id).map(a => a.course_id));
  return db.courses
    .filter(course => ids.has(course.id))
    .sort((a, b) => a.title.localeCompare(b.title, 'vi'));
}

export const lessonsOf = (course: CourseRecord): LessonRecord[] =>
  course.modules.flatMap(module => module.lessons);

export function courseProgressFields(userId: string, course: CourseRecord): CourseProgressFields {
  const lessons = lessonsOf(course);
  const records = lessons
    .map(lesson => lessonProgressOf(userId, lesson.id))
    .filter(record => record !== undefined);
  const certificate = certificateOf(userId, course.id);
  const lastActivity = records
    .filter(record => record.status !== 'not_started')
    .map(record => record.updated_at)
    .sort()
    .at(-1);
  return {
    ...courseProgressOf(userId, course),
    completed_lessons: lessons.filter(l => lessonStatusOf(userId, l.id) === 'completed').length,
    total_lessons: lessons.length,
    last_activity_at: lastActivity ?? null,
    certificate: certificate ? {id: certificate.id, issued_at: certificate.issued_at} : null,
  };
}

export function countStatuses(statuses: LearningStatus[]): ProgressCounts {
  const count = (status: LearningStatus) => statuses.filter(s => s === status).length;
  return {
    total: statuses.length,
    not_started: count('not_started'),
    in_progress: count('in_progress'),
    completed: count('completed'),
  };
}

export function addCounts(a: ProgressCounts, b: ProgressCounts): ProgressCounts {
  return {
    total: a.total + b.total,
    not_started: a.not_started + b.not_started,
    in_progress: a.in_progress + b.in_progress,
    completed: a.completed + b.completed,
  };
}

export const EMPTY_COUNTS: ProgressCounts = {
  total: 0,
  not_started: 0,
  in_progress: 0,
  completed: 0,
};

export function average(values: number[]): number {
  return values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : 0;
}

/** Responses to a survey lesson from the given learners, newest first. */
export function surveyResponsesOf(lessonId: string, learners: UserRecord[]) {
  const ids = new Set(learners.map(learner => learner.id));
  return db.surveyResponses
    .filter(response => response.lesson_id === lessonId && ids.has(response.user_id))
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
}

/** A survey lesson of one of the group's courses. */
export function findGroupSurvey(group: GroupRecord, lessonId: string) {
  for (const course of assignedCourses(group)) {
    for (const module of course.modules) {
      const lesson = module.lessons.find(candidate => candidate.id === lessonId);
      if (lesson?.survey) return {course, module, lesson, survey: lesson.survey};
    }
  }
  return null;
}
