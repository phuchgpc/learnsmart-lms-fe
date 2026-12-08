/** Group admin API types — groups, topics, assigned courses (integration doc §8.1, §8.3, §8.4). */
export type GroupPerson = {id: string; full_name: string; email: string};

export type Group = {
  id: string;
  name: string;
  description: string;
  cover_url: string | null;
  /** The group's accent color, `#RRGGBB` / `#RRGGBBAA`; "" or null = the LearnSmart default. */
  accent_color: string | null;
  seat_limit: number;
  seats_used: number;
  seats_left: number;
  /** The current user is the group admin (people). */
  is_admin: boolean;
  /** The current user is the course admin (courses). */
  is_course_admin: boolean;
  /** The two admins, null while unassigned. */
  admin?: GroupPerson | null;
  course_admin?: GroupPerson | null;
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

/* Course settings of a group (read by both admins, written by the course admin) -------------------------------- */

/** `free`: any order; `sequential`: a lesson opens once the earlier required ones are done. */
export type LearningMode = 'free' | 'sequential';

export type SettingsLessonKind = 'scorm' | 'video' | 'survey';

export type CourseSettingsLesson = {
  id: string;
  title: string;
  kind: SettingsLessonKind;
  order: number;
  is_optional: boolean;
};

export type CourseSettingsModule = {
  id: string;
  title: string;
  lessons: CourseSettingsLesson[];
};

/** GET / PUT /groups/{g}/courses/{c}/settings/ */
export type CourseSettings = {
  learning_mode: LearningMode;
  /** false = the player hides the seek bar (the SPA enforces it; the API only returns the flag). */
  allow_seek: boolean;
  optional_lesson_ids: string[];
  modules: CourseSettingsModule[];
};

/** PUT body: 400 `invalid_course_settings` when a lesson is foreign or none stays required. */
export type CourseSettingsUpdate = {
  learning_mode: LearningMode;
  allow_seek?: boolean;
  optional_lesson_ids: string[];
};

/* Certificates issued in a group (read-only for both admins) ------------------------------------------ */

export type CertificateStatus = 'pending' | 'ready' | 'failed';

export type GroupCertificate = {
  id: string;
  course_id: string;
  course_title: string;
  group_id: string;
  full_name: string;
  learner_id: string;
  learner_email: string;
  /** Completion date (YYYY-MM-DD). */
  completed_on: string;
  issued_at: string;
  status: CertificateStatus;
};

export interface GroupCertificateListParams {
  course?: string;
  page?: number;
  pageSize?: number;
}
