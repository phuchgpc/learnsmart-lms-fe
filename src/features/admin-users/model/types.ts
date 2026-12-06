/** Learners of a group (integration doc §8.2). `id` is the user id. */
export type LearnerStatus = 'active' | 'pending' | 'blocked';

export type GroupLearner = {
  id: string;
  email: string;
  full_name: string;
  /** pending = invited, no password yet. */
  status: LearnerStatus;
  is_group_admin: boolean;
  /** Course staff of the group: course settings and reports, nothing else. */
  is_staff: boolean;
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
] as const;
export type LearnerOrdering = (typeof LEARNER_ORDERINGS)[number];

export interface LearnerListParams {
  group: string;
  /** Email or name, accent-insensitive. */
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
