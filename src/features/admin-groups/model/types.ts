/** Group admin API types — groups, topics, assigned courses (integration doc §8.1, §8.3, §8.4). */
export type Group = {
  id: string;
  name: string;
  description: string;
  cover_url: string | null;
  seat_limit: number;
  seats_used: number;
  seats_left: number;
  /** The current user administers this group. */
  is_admin: boolean;
  created_at: string;
};

export interface GroupUpdate {
  name?: string;
  description?: string;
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
  topics: Topic[];
  assigned_at: string;
};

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
