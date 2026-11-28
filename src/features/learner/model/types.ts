import type {LearningStatus} from '@/shared/model/learningStatus';

/** Learner API types (integration doc §7). `status` / `percent` = the learner's own progress. */
export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  status: LearningStatus;
  percent: number;
}

export type LessonKind = 'scorm' | 'video' | 'survey';

export interface LessonSummary {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  status: LearningStatus;
}

export interface CourseModule {
  id: string;
  title: string;
  order: number;
  lessons: LessonSummary[];
}

export interface CourseDetail extends CourseSummary {
  modules: CourseModule[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  /** Only the courses assigned to this learner, in path order. */
  courses: CourseSummary[];
}

export interface CourseListParams {
  group?: string;
  topic?: string;
  /** Matches the title. */
  search?: string;
  page?: number;
  pageSize?: number;
}

/* Lesson content & progress — phase 2 (proposed API, see docs/phase2-api-de-xuat.md) ---------- */

export type VideoState = 'processing' | 'ready' | 'failed';

export interface LessonVideo {
  state: VideoState;
  duration_seconds: number | null;
  /** HLS master playlist with a short-lived token in the URL (works without headers, so also
   * in Safari's native player); null until `ready`. */
  playlist_url: string | null;
  poster_url: string | null;
  /** Where the learner stopped last time (resume). */
  position_seconds: number;
}

export interface LessonScorm {
  version: '1.2' | '2004';
}

/** GET /lessons/{id}/ */
export interface LessonDetail {
  id: string;
  course_id: string;
  title: string;
  kind: LessonKind;
  status: LearningStatus;
  percent: number;
  /** Set for kind `video`. */
  video: LessonVideo | null;
  /** Set for kind `scorm`. */
  scorm: LessonScorm | null;
}

/** POST /lessons/{id}/progress/ — video heartbeat (every 30 s, on pause / end / leaving). */
export interface VideoProgressInput {
  position_seconds: number;
  /** Seconds actually played since the previous report (seeking does not count). */
  watched_seconds: number;
  duration_seconds: number;
}

export interface LessonProgress {
  status: LearningStatus;
  percent: number;
  position_seconds: number;
}

/** POST /lessons/{id}/scorm/launch/ — the player page (backend origin) to put in an iframe. */
export interface ScormLaunch {
  attempt_id: string;
  player_url: string;
  expires_at: string;
}
