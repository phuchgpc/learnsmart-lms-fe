import type {LessonKind, SurveyQuestion, SurveyQuestionKind} from '@/features/learner/model/types';

/**
 * Catalog management API (proposed: docs/catalog-api-de-xuat.md). Course admins see the
 * courses they administer; master admins see every course.
 */

export const COURSE_STATUSES = ['draft', 'published'] as const;
/** `draft` is hidden from learners. */
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export interface PersonRef {
  id: string;
  full_name: string;
}

/** A type alias (not an interface) so table rows satisfy `Record<string, unknown>`. */
export type CatalogCourseSummary = {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  status: CourseStatus;
  module_count: number;
  lesson_count: number;
  /** Groups the course is assigned to. An assigned course cannot be deleted. */
  group_count: number;
  /** Course admins ("giáo viên bộ môn"). */
  admins: PersonRef[];
  updated_at: string;
};

/* Uploaded content ------------------------------------------------------------ */

export type VideoAssetState = 'uploading' | 'processing' | 'ready' | 'failed';

export interface VideoAsset {
  id: string;
  original_name: string;
  size_bytes: number;
  state: VideoAssetState;
  /** Known once `ready`. */
  duration_seconds: number | null;
  /** Why encoding failed (`failed`). */
  error: string | null;
  created_at: string;
}

export type ScormPackageState = 'uploading' | 'validating' | 'ready' | 'invalid';

export interface ScormPackage {
  id: string;
  original_name: string;
  size_bytes: number;
  state: ScormPackageState;
  /** Read from the manifest once validated. */
  version: '1.2' | '2004' | null;
  /** Why the package was rejected (`invalid`). */
  error: string | null;
  created_at: string;
}

/** Presigned multipart upload: PUT each part to its URL, keep the `ETag` of each response. */
export interface MultipartUpload {
  part_size: number;
  parts: {part_number: number; url: string}[];
}

export interface VideoUploadStart {
  video: VideoAsset;
  upload: MultipartUpload;
}

export interface ScormUploadStart {
  scorm_package: ScormPackage;
  upload: MultipartUpload;
}

export const UPLOAD_KINDS = ['video', 'scorm'] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

/** SAD 1.1 / 5.7: MP4 up to 2 GB, SCORM zip up to 500 MB. */
export const UPLOAD_RULES = {
  video: {extension: 'mp4', contentType: 'video/mp4', maxBytes: 2 * 1024 ** 3},
  scorm: {extension: 'zip', contentType: 'application/zip', maxBytes: 500 * 1024 ** 2},
} as const satisfies Record<UploadKind, {extension: string; contentType: string; maxBytes: number}>;

/** Course thumbnails and learning path covers (same rules as group covers). */
export const CATALOG_IMAGE_RULES = {
  accept: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 50 * 1024 * 1024,
} as const;

/* Course structure ------------------------------------------------------------ */

export interface CatalogSurvey {
  description: string;
  questions: SurveyQuestion[];
  /** Learners who answered. Once there are answers, only wording can change. */
  response_count: number;
}

export interface CatalogLesson {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  /** kind `video`; null until a video is attached. */
  video: VideoAsset | null;
  /** kind `scorm`; null until a package is attached. */
  scorm_package: ScormPackage | null;
  /** kind `survey`. */
  survey: CatalogSurvey | null;
}

export interface CatalogModule {
  id: string;
  title: string;
  order: number;
  lessons: CatalogLesson[];
}

export interface CatalogCourse extends CatalogCourseSummary {
  modules: CatalogModule[];
}

export interface CatalogCourseListParams {
  search?: string;
  status?: CourseStatus;
  page?: number;
  pageSize?: number;
}

export interface CourseInfoInput {
  title: string;
  description: string;
}

/** Full order of modules and their lessons (a lesson may move to another module). */
export interface CourseStructureInput {
  modules: {id: string; lesson_ids: string[]}[];
}

/** A question as sent: `id` null for a new question / option. */
export interface SurveyQuestionInput {
  id: string | null;
  kind: SurveyQuestionKind;
  prompt: string;
  is_required: boolean;
  options: {id: string | null; label: string}[];
  max_length: number | null;
}

export interface SurveyInput {
  description: string;
  questions: SurveyQuestionInput[];
}

export interface NewLessonInput {
  title: string;
  kind: LessonKind;
  video_id?: string;
  scorm_package_id?: string;
  survey?: SurveyInput;
}

/** The kind never changes; attach another upload to replace the content. */
export interface LessonPatch {
  title?: string;
  video_id?: string;
  scorm_package_id?: string;
  survey?: SurveyInput;
}

/* Learning paths -------------------------------------------------------------- */

export interface PathCourse {
  id: string;
  title: string;
  thumbnail_url: string | null;
  status: CourseStatus;
}

export type CatalogLearningPath = {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  /** In path order. */
  courses: PathCourse[];
  updated_at: string;
};

export interface LearningPathListParams {
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface LearningPathInfoInput {
  title: string;
  description: string;
}
