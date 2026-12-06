import type {LearningStatus} from '@/shared/model/learningStatus';

/** Learner API types (integration doc §7). `status` / `percent` = the learner's own progress. */
export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  /**
   * Estimated time to finish the course, in minutes; null or absent = no estimate (no badge).
   * Proposed field, mock only so far: the real backend does not send it yet.
   */
  estimated_minutes?: number | null;
  status: LearningStatus;
  percent: number;
  /**
   * A required course (vs. optional). Proposed field (docs/catalog-api-de-xuat.md): absent
   * from the real backend → treated as optional.
   */
  is_required?: boolean;
}

export type LessonKind = 'scorm' | 'video' | 'survey';

export interface LessonSummary {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  status: LearningStatus;
  /** Video lessons: a required video cannot be skipped through. Proposed field. */
  is_required?: boolean;
}

export interface CourseModule {
  id: string;
  title: string;
  order: number;
  lessons: LessonSummary[];
}

export interface CourseDetail extends CourseSummary {
  modules: CourseModule[];
  /**
   * Lessons must be taken in order: one opens when the one before it is completed, and the
   * contents list only shows them. Proposed field: absent → free order.
   */
  is_sequential?: boolean;
  /** Not in the backend yet (BE-30): only the mock sends it. */
  certificate?: {id: string; issued_at: string} | null;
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

/* Lesson content & progress — integration doc §7.4–7.7 --------------------------------------- */

export interface LessonVideo {
  /** false while the video is still being encoded. */
  ready: boolean;
  /** API path of the HLS master playlist (no host), needs the Bearer token (doc §7.4). */
  playlist_url: string;
  duration_seconds: number | null;
  /** Where the learner stopped last time (resume). */
  resume_position_seconds: number;
  /** Furthest point reached (proposed; the progress API already keeps it). Absent → resume. */
  max_position_seconds?: number;
  percent: number;
}

/** "2004_3rd" / "2004_4th" are both played as SCORM 2004. */
export type ScormPackageVersion = '1.2' | '2004_3rd' | '2004_4th';

export interface LessonScorm {
  ready: boolean;
  version: ScormPackageVersion;
  /** `review` once completed: commits are accepted but nothing is saved. */
  mode: 'normal' | 'review';
  /** 0–100: `cmi.progress_measure` (SCORM 2004 that reports it), 100 when completed. */
  percent: number;
  launch_endpoint: string;
}

/** GET /lessons/{id}/ — exactly one of `video` / `scorm` / `survey` is set, by `kind`. */
export interface LessonDetail {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  status: LearningStatus;
  /** Required video: no skipping ahead. Proposed field. */
  is_required?: boolean;
  module: {id: string; title: string};
  course: {id: string; title: string};
  video: LessonVideo | null;
  scorm: LessonScorm | null;
  survey: LessonSurvey | null;
}

/** PUT /lessons/{id}/progress/ — the player sends the position about every 10 s. */
export interface VideoProgressInput {
  position_seconds: number;
}

export interface LessonProgress {
  status: LearningStatus;
  percent: number;
  last_position_seconds: number;
  max_position_seconds: number;
}

/** POST /lessons/{id}/scorm/launch/ — the cmi map and the iframe path (same origin, token inside). */
export interface ScormLaunch {
  version: ScormPackageVersion;
  mode: 'normal' | 'review';
  launch_url: string;
  cmi: Record<string, string>;
}

/* Surveys & certificates — phase 3 (proposed API, see docs/phase3-api-de-xuat.md) ----------- */

export type SurveyQuestionKind = 'text' | 'single' | 'multiple';

export interface SurveyQuestion {
  id: string;
  kind: SurveyQuestionKind;
  prompt: string;
  is_required: boolean;
  /** Choices for `single` / `multiple`; empty for `text`. */
  options: {id: string; label: string}[];
  /** `text` only; null = no limit beyond the server's. */
  max_length: number | null;
}

/** One answer: `text` for text questions, `option_ids` for choices. */
export interface SurveyAnswer {
  question_id: string;
  text: string | null;
  option_ids: string[];
}

export interface SurveyResponse {
  submitted_at: string;
  answers: SurveyAnswer[];
}

/* Learner survey form — integration doc §7.8 ------------------------------------------------ */

export type LessonSurveyQuestionKind = 'text' | 'single' | 'multi';

export interface LessonSurveyQuestion {
  id: string;
  text: string;
  kind: LessonSurveyQuestionKind;
  is_required: boolean;
  order: number;
  /** For `single` / `multi`; empty for `text`. */
  choices: {id: string; text: string}[];
}

/** One answer: `text` for text questions, `choice_ids` for choices. */
export interface LessonSurveyAnswer {
  question_id: string;
  text?: string;
  choice_ids?: string[];
}

/** The survey part of GET /lessons/{id}/. */
export interface LessonSurvey {
  id: string;
  title: string;
  description: string;
  questions: LessonSurveyQuestion[];
  /** null until the learner has submitted (one submission per learner). */
  submitted_at: string | null;
  answers: LessonSurveyAnswer[] | null;
  submit_endpoint: string;
}

/** POST /lessons/{id}/survey/ → 201 */
export interface SurveySubmitResult {
  submitted_at: string;
  answers: LessonSurveyAnswer[];
}

/** Most characters the backend accepts in a text answer (after trimming). */
export const SURVEY_TEXT_MAX_LENGTH = 5000;

/** GET /me/certificates/ */
export interface Certificate {
  id: string;
  course_id: string;
  course_title: string;
  issued_at: string;
}

/** Short-lived download link (presigned on the real backend). */
export interface DownloadLink {
  url: string;
  expires_at: string;
}
