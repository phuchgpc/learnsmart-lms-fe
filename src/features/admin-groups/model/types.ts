import type {LessonKind} from '@/features/learner/model/types';

/** Group admin API types — groups, topics, assigned courses (integration doc §8.1, §8.3, §8.4). */
export type Group = {
  id: string;
  name: string;
  description: string;
  cover_url: string | null;
  /** The group's accent color, `#rrggbb`; null = the LearnSmart default (proposed field). */
  accent_color: string | null;
  seat_limit: number;
  seats_used: number;
  seats_left: number;
  /** The current user administers this group. */
  is_admin: boolean;
  /** The current user is this group's course admin (proposed field). */
  is_course_admin: boolean;
  created_at: string;
};

export interface GroupUpdate {
  name?: string;
  description?: string;
  /** `#rrggbb`, or null to go back to the default. */
  accent_color?: string | null;
}

export type Topic = {
  id: string;
  name: string;
};

export type GroupCourse = {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  /** null = draft (proposed catalog API). */
  published_at: string | null;
  /** How this group takes the course: its own setting, else the course's default (proposed). */
  is_required: boolean;
  is_sequential: boolean;
  topics: Topic[];
  assigned_at: string;
};

/** A lesson of a group's course; `is_required` = this group's "must watch" (videos only). */
export interface GroupCourseLesson {
  id: string;
  title: string;
  kind: LessonKind;
  is_required: boolean;
}

/** One course of the group with its lessons, as the group takes them (proposed). */
export type GroupCourseDetail = GroupCourse & {
  modules: {id: string; title: string; lessons: GroupCourseLesson[]}[];
};

/** What a group's course admin changes about one course: only this group is affected. */
export interface GroupCourseUpdate {
  topic_ids?: string[];
  is_required?: boolean;
  is_sequential?: boolean;
  /** Video lessons' "must watch" flags for this group. */
  lessons?: {id: string; is_required: boolean}[];
}

export interface GroupCourseListParams {
  topic?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

/** Cover upload rules (§8.1); the server converts to WebP, max 2560 px. */
export const GROUP_COVER_RULES = {
  accept: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 50 * 1024 * 1024,
} as const;
