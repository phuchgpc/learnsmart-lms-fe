import type {GroupLearner} from '@/features/admin-users/model/types';
import type {LessonKind} from '@/features/learner/model/types';
import type {PageParams} from '@/lib/api/pagination';
import type {LearningStatus} from '@/shared/model/learningStatus';

/**
 * Admin dashboard and reports (phase 3: proposed API, docs/phase3-api-de-xuat.md §3).
 * Numbers cover the group's current learners: members who are not blocked, minus the
 * group admin. One learner × one course = one enrollment.
 * Row types are `type` aliases: Astryx Table rows need an index signature.
 */

export type GroupRef = {
  id: string;
  name: string;
};

export type CourseRef = {
  id: string;
  title: string;
  thumbnail_url: string | null;
};

/** Enrollments (or learners of one course) by course status. */
export type ProgressCounts = {
  total: number;
  not_started: number;
  in_progress: number;
  completed: number;
};

/** One course of one group. */
export type CourseStats = {
  group: GroupRef;
  course: CourseRef;
  progress: ProgressCounts;
  average_percent: number;
};

/** One survey lesson of one group's course. */
export type SurveyStats = {
  group: GroupRef;
  course: {id: string; title: string};
  lesson: {id: string; title: string};
  learners: number;
  responses: number;
};

export type Dashboard = {
  /** Groups in scope: the one asked for, or every group the user administers. */
  groups: GroupRef[];
  /** Distinct members (group admins excluded). */
  learners: {active: number; pending: number; blocked: number};
  seats: {limit: number; used: number};
  progress: ProgressCounts;
  certificates: number;
  survey_responses: number;
  courses: CourseStats[];
  surveys: SurveyStats[];
};

export type DashboardParams = {
  /** Omitted = all groups the user administers. */
  group?: string;
};

/* Course report (one group's course) ---------------------------------------------- */

export type LessonStats = {
  id: string;
  title: string;
  kind: LessonKind;
  module_title: string;
  completed: number;
  in_progress: number;
  /** Survey lessons: submitted responses; null for other kinds. */
  responses: number | null;
};

export type CourseReport = {
  course: CourseRef & {description: string};
  progress: ProgressCounts;
  average_percent: number;
  certificates: number;
  lessons: LessonStats[];
};

/** A learner's standing in one course. */
export type CourseProgressFields = {
  status: LearningStatus;
  percent: number;
  completed_lessons: number;
  total_lessons: number;
  /** Last lesson activity; null when never started. */
  last_activity_at: string | null;
  certificate: {id: string; issued_at: string} | null;
};

export type LearnerRef = {
  id: string;
  full_name: string;
  email: string;
  /** Proposed (absent from the real backend so far). */
  employee_code?: string | null;
};

export type CourseLearner = CourseProgressFields & {
  learner: LearnerRef;
};

export type CourseLearnerListParams = PageParams & {
  status?: LearningStatus;
  /** Name, email or employee code, accent-insensitive. */
  search?: string;
};

/* Learner progress (one member of a group) --------------------------------------- */

export type LearnerCourse = CourseProgressFields & CourseRef;

export type LearnerProgress = {
  learner: GroupLearner;
  summary: ProgressCounts & {certificates: number};
  learning_paths: {id: string; title: string; courses: LearnerCourse[]}[];
  /** Group courses outside every learning path. */
  other_courses: LearnerCourse[];
};
