import type {LessonKind, SurveyQuestion, SurveyQuestionKind} from '@/features/learner/model/types';

/**
 * Catalog management API (proposed: docs/catalog-api-de-xuat.md). Master admins only: they
 * create and edit courses, their lessons and files, and give courses to groups. A group's course
 * admin does not touch content — they set how their group takes a course (see admin-groups) and
 * edit learning paths, within the courses given to their group.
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
  /** Default for every group: a required course (vs. optional). A group's course admin may differ. */
  is_required: boolean;
  /** Default for every group: lessons must be taken in order. A group's course admin may differ. */
  is_sequential: boolean;
  /** Course admins of the groups the course is given to. */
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

/* Resource library (item 22) --------------------------------------------------- */

/** Library filter: `processing` = encoding / validating, `error` = failed / invalid. */
export const RESOURCE_STATUSES = ['ready', 'processing', 'error'] as const;
export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];

export const RESOURCE_USAGES = ['used', 'unused'] as const;
export type ResourceUsageFilter = (typeof RESOURCE_USAGES)[number];

/** A lesson that shows the resource. */
export interface ResourceUsage {
  course: {id: string; title: string; status: CourseStatus};
  lesson: {id: string; title: string};
  /** The user administers that course (master admins: every course). */
  can_manage: boolean;
}

export type ResourceState = Exclude<VideoAssetState | ScormPackageState, 'uploading'>;

/**
 * A finished upload, shared by every course admin (uploads still `uploading` are not listed).
 * A type alias so table rows satisfy `Record<string, unknown>`.
 */
export type CatalogResource = {
  id: string;
  kind: UploadKind;
  original_name: string;
  size_bytes: number;
  state: ResourceState;
  /** Video, once `ready`. */
  duration_seconds: number | null;
  /** SCORM package, once `ready`. */
  version: '1.2' | '2004' | null;
  /** Why encoding / validation failed. */
  error: string | null;
  uploaded_by: PersonRef;
  created_at: string;
  usages: ResourceUsage[];
  /** Uploader or master admin. A resource still in use cannot be deleted (409). */
  can_delete: boolean;
};

export interface ResourceListParams {
  search?: string;
  kind?: UploadKind;
  status?: ResourceStatus;
  usage?: ResourceUsageFilter;
  page?: number;
  pageSize?: number;
}

/** Short-lived signed stream of a `ready` video, for admins to watch before using it. */
export interface VideoPreview {
  playlist_url: string;
  poster_url: string | null;
}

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
  /** Video lessons: learners cannot skip through a required video. Proposed field. */
  is_required: boolean;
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
  /** Groups the course is given to. */
  groups: GroupOption[];
  modules: CatalogModule[];
}

/** A group a course can be given to, with its course admin (the one who sets how it takes the course). */
export type GroupOption = {
  id: string;
  name: string;
  course_admin: PersonRef | null;
};

export interface CatalogCourseListParams {
  search?: string;
  status?: CourseStatus;
  page?: number;
  pageSize?: number;
}

export interface CourseInfoInput {
  title: string;
  description: string;
  is_required?: boolean;
  is_sequential?: boolean;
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
  is_required?: boolean;
  video_id?: string;
  scorm_package_id?: string;
  survey?: SurveyInput;
}

/** The kind never changes; attach another upload to replace the content. */
export interface LessonPatch {
  title?: string;
  is_required?: boolean;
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
