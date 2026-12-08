/** Learners of a group (integration doc §8.2). `id` is the user id. */
export type LearnerStatus = 'active' | 'pending' | 'blocked';

export type GroupLearner = {
  id: string;
  email: string;
  full_name: string;
  /**
   * The person's ID at their company (proposed; absent from the real backend so far). Optional,
   * one per account, unique within a group.
   */
  eid?: string | null;
  /** pending = invited, no password yet. */
  status: LearnerStatus;
  is_group_admin: boolean;
  /** The group's course admin (manages courses, not people). */
  is_course_admin: boolean;
  last_login: string | null;
  joined_at: string;
};

export const LEARNER_ORDERINGS = [
  '-created_at',
  'created_at',
  'full_name',
  '-full_name',
  'email',
  '-email',
  'eid',
  '-eid',
] as const;
export type LearnerOrdering = (typeof LEARNER_ORDERINGS)[number];

/** Orderings that need the employee code (hidden while the backend lacks it). */
export const EMPLOYEE_CODE_ORDERINGS: readonly LearnerOrdering[] = ['eid', '-eid'];

/** Longest employee code the API takes. */
export const EMPLOYEE_CODE_MAX = 50;

export interface LearnerListParams {
  group: string;
  /** Name, email or employee code, accent-insensitive. */
  search?: string;
  status?: LearnerStatus;
  ordering?: LearnerOrdering;
  page?: number;
  pageSize?: number;
}

export interface NewLearner {
  group: string;
  email: string;
  full_name: string;
  /** Sent only when the backend takes it (features.employeeCode); null = none. */
  eid?: string | null;
}

/** PATCH a learner's account: name and / or employee code (null clears it). */
export interface LearnerUpdate {
  full_name?: string;
  eid?: string | null;
}

export type ImportSkipReason = 'duplicate_in_file' | 'already_member';

export interface ImportResult {
  added: number;
  restored: number;
  skipped: {row: number; email: string; reason: ImportSkipReason}[];
}

export type ImportTemplateType = 'csv' | 'xlsx';

/** Import file rules (§8.2). All or nothing. */
export const LEARNER_IMPORT_RULES = {
  accept: ['.csv', '.xlsx'],
  maxBytes: 2 * 1024 * 1024,
  maxRows: 500,
} as const;
