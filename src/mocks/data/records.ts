/** In-memory records of the mock backend (server-side shapes, not API responses). */
import type {ScormPackageState, VideoAssetState} from '@/features/admin-catalog/model/types';
import type {LessonKind, SurveyAnswer, SurveyQuestion} from '@/features/learner/model/types';
import type {ScormVersion} from '@/lib/scorm/runtime';
import type {LearningStatus} from '@/shared/model/learningStatus';

export interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  /**
   * The person's ID at their company (proposed): optional, set by the group admin, used to
   * identify and search learners and printed on certificates. Unique among a group's members.
   */
  eid?: string | null;
  /** null = invited, no password yet (status `pending`). */
  password: string | null;
  /** false = locked by an admin (cannot sign in). */
  is_active: boolean;
  /** Django superuser: Django Admin only, not the SPA. */
  is_staff: boolean;
  /** Master admin (SAD 5.7): manages staff in the SPA. Proposed role `master_admin`. */
  is_master_admin?: boolean;
  avatar_url: string | null;
  created_at: string;
  last_login: string | null;
}

export interface GroupRecord {
  id: string;
  name: string;
  description: string;
  cover_url: string | null;
  /** `#rrggbb` or null (the LearnSmart default). */
  accent_color: string | null;
  seat_limit: number;
  /** The group admin (people); null after their rights are removed. */
  admin_id: string | null;
  /** The course admin (courses); null = only the super admin manages the courses. */
  course_admin_id: string | null;
  created_at: string;
}

export interface MembershipRecord {
  group_id: string;
  user_id: string;
  blocked: boolean;
  joined_at: string;
}

/** A group's rules for one of its courses (absent = free, every lesson required). */
export interface CourseSettingsRecord {
  group_id: string;
  course_id: string;
  learning_mode: 'free' | 'sequential';
  optional_lesson_ids: string[];
  /** false = the SPA hides the seek bar. Missing = true. */
  allow_seek?: boolean;
}

export interface TopicRecord {
  id: string;
  group_id: string;
  name: string;
}

export interface LessonRecord {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  /** kind `video`: the uploaded video (`db.videos`); missing until one is attached. */
  video_id?: string;
  /** kind `scorm`: the uploaded package (`db.scormPackages`). */
  scorm_package_id?: string;
  /** kind `survey`: the questions. */
  survey?: {description: string; questions: SurveyQuestion[]};
}

export interface ModuleRecord {
  id: string;
  title: string;
  order: number;
  lessons: LessonRecord[];
}

export interface CourseRecord {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  /** Estimated time to finish the course, in minutes; null = no estimate yet. */
  estimated_minutes: number | null;
  /** null = draft: hidden from learners. */
  published_at: string | null;
  created_at: string;
  updated_at: string;
  modules: ModuleRecord[];
}

/**
 * An uploaded video (proposed catalog API). Every mock video plays one demo HLS stream; the
 * state moves from `processing` to `ready` at `settles_at` (none = stays as it is).
 */
export interface VideoRecord {
  id: string;
  original_name: string;
  size_bytes: number;
  state: VideoAssetState;
  duration_seconds: number;
  playlist_url: string;
  poster_url: string;
  error: string | null;
  uploaded_by: string;
  created_at: string;
  settles_at?: number;
}

/** An uploaded SCORM package; `validating` ends at `settles_at` with `outcome`. */
export interface ScormPackageRecord {
  id: string;
  original_name: string;
  size_bytes: number;
  state: ScormPackageState;
  version: ScormVersion | null;
  /** Mock: every package runs one demo package. */
  entry_url: string;
  error: string | null;
  uploaded_by: string;
  created_at: string;
  settles_at?: number;
  outcome?: {version: ScormVersion | null; error: string | null};
}

export interface AssignmentRecord {
  group_id: string;
  course_id: string;
  assigned_at: string;
  topic_ids: string[];
}

export interface LearningPathRecord {
  id: string;
  /** The group that owns the path: its admin and course staff manage it, its learners see it. */
  group_id: string;
  title: string;
  description: string;
  cover_url: string | null;
  course_ids: string[];
  updated_at: string;
}

/** One learner's progress in one lesson. Course progress is derived from these. */
export interface LessonProgressRecord {
  user_id: string;
  lesson_id: string;
  status: LearningStatus;
  percent: number;
  /** Video: where the learner stopped. */
  position_seconds: number;
  /** Video: seconds actually played (seeking does not count), capped at the duration. */
  watched_seconds: number;
  /** Last change (admin reports: "last activity"). */
  updated_at: string;
}

/** One SCORM attempt per learner and lesson, reused across sessions. */
export interface ScormAttemptRecord {
  id: string;
  user_id: string;
  lesson_id: string;
  version: ScormVersion;
  /** Launch token (the real backend's is short-lived; the mock keeps the latest). */
  token: string;
  /** Saved values the SCO wrote. */
  cmi: Record<string, string>;
  total_seconds: number;
  created_at: string;
}

/** One submission per learner and survey lesson. */
export interface SurveyResponseRecord {
  user_id: string;
  lesson_id: string;
  submitted_at: string;
  answers: SurveyAnswer[];
}

/** Issued once, when the learner completes the course. */
export interface CertificateRecord {
  id: string;
  user_id: string;
  course_id: string;
  issued_at: string;
}

export interface LibraryRecord {
  id: string;
  group_id: string;
  original_name: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: string;
  created_at: string;
  /** pending until the upload is confirmed. */
  state: 'pending' | 'ready';
  /** Object URL of the uploaded bytes (mock only; lost on reload). */
  blob_url?: string;
}

/** An account on the staff list (proposed staff API). Rights: groups.admin_id, courseAdmins. */
export interface StaffRecord {
  user_id: string;
  created_at: string;
}

/** Course admin ("giáo viên bộ môn") of one course. */
export interface CourseAdminRecord {
  user_id: string;
  course_id: string;
}

export interface EmailLinkRecord {
  kind: 'reset' | 'invitation';
  user_id: string;
  token: string;
  expires_at: number;
  used: boolean;
}

export interface MockDatabase {
  users: UserRecord[];
  groups: GroupRecord[];
  memberships: MembershipRecord[];
  topics: TopicRecord[];
  courses: CourseRecord[];
  videos: VideoRecord[];
  scormPackages: ScormPackageRecord[];
  assignments: AssignmentRecord[];
  learningPaths: LearningPathRecord[];
  lessonProgress: LessonProgressRecord[];
  scormAttempts: ScormAttemptRecord[];
  surveyResponses: SurveyResponseRecord[];
  certificates: CertificateRecord[];
  library: LibraryRecord[];
  courseSettings: CourseSettingsRecord[];
  staff: StaffRecord[];
  courseAdmins: CourseAdminRecord[];
  emailLinks: EmailLinkRecord[];
}
