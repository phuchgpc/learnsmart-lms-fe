import {endpoints} from '@/lib/api/endpoints';
import {uploadParts} from '@/lib/api/multipartUpload';
import {MAX_PAGE_SIZE, toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import {
  UPLOAD_RULES,
  type CatalogCourse,
  type CatalogCourseListParams,
  type CatalogCourseSummary,
  type CatalogLesson,
  type CatalogModule,
  type CourseInfoInput,
  type CourseStructureInput,
  type GroupOption,
  type LessonPatch,
  type NewLessonInput,
  type ScormPackage,
  type ScormUploadStart,
  type VideoAsset,
  type VideoUploadStart,
} from '../model/types';

function imageForm(image: File) {
  const body = new FormData();
  body.append('image', image);
  return body;
}

export interface UploadOptions {
  /** 0–1 over the whole file. */
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/**
 * Start → PUT the parts to storage → complete. A failed or cancelled upload is aborted on the
 * server (best effort) so it does not linger in `uploading`.
 */
async function multipartUpload<Asset>(
  start: () => Promise<{asset: Asset & {id: string}; upload: VideoUploadStart['upload']}>,
  file: File,
  urls: {complete: (id: string) => string; abort: (id: string) => string},
  {onProgress, signal}: UploadOptions,
): Promise<Asset> {
  const {asset, upload} = await start();
  try {
    const parts = await uploadParts(upload, file, {onProgress, signal});
    return await apiRequest<Asset>(urls.complete(asset.id), {
      method: 'POST',
      body: {parts},
      signal,
    });
  } catch (error) {
    void apiRequest(urls.abort(asset.id), {method: 'POST'}).catch(() => undefined);
    throw error;
  }
}

/** Catalog management (proposed, docs/catalog-api-de-xuat.md). */
export const catalogApi = {
  /* Courses ---------------------------------------------------------------- */

  /** Master admins only (403 otherwise): every course. */
  listCourses({search, status, ...page}: CatalogCourseListParams = {}) {
    return apiRequest<Paginated<CatalogCourseSummary>>(endpoints.catalogCourses, {
      query: {search, status, ...toPageQuery(page)},
    });
  },

  /** A new draft, in no group yet (give it to groups with `setCourseGroups`). */
  createCourse(input: CourseInfoInput) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourses, {method: 'POST', body: input});
  },

  /** 404 `course_not_found`. */
  getCourse(courseId: string) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourse(courseId));
  },

  updateCourse(courseId: string, input: Partial<CourseInfoInput>) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourse(courseId), {
      method: 'PATCH',
      body: input,
    });
  },

  /** Every group: what a course can be given to (master admins). */
  listGroups() {
    return apiRequest<Paginated<GroupOption>>(endpoints.catalogGroups, {
      query: toPageQuery({pageSize: MAX_PAGE_SIZE}),
    });
  },

  /**
   * Replaces the groups the course is given to (master admins). A group that gets it starts with
   * no settings for it (free order, every lesson required); one that loses it drops its settings,
   * topics and learning path places for the course.
   */
  setCourseGroups(courseId: string, groupIds: string[]) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourseGroups(courseId), {
      method: 'PUT',
      body: {group_ids: groupIds},
    });
  },

  /** 409 `course_assigned` while a group has the course. */
  deleteCourse(courseId: string) {
    return apiRequest<void>(endpoints.catalogCourse(courseId), {method: 'DELETE'});
  },

  uploadThumbnail(courseId: string, image: File) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourseThumbnail(courseId), {
      method: 'POST',
      body: imageForm(image),
    });
  },

  deleteThumbnail(courseId: string) {
    return apiRequest<void>(endpoints.catalogCourseThumbnail(courseId), {method: 'DELETE'});
  },

  /** 409 `course_not_ready` (errors keyed by lesson id) until every lesson is ready. */
  publish(courseId: string) {
    return apiRequest<CatalogCourse>(endpoints.catalogCoursePublish(courseId), {method: 'POST'});
  },

  unpublish(courseId: string) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourseUnpublish(courseId), {
      method: 'POST',
    });
  },

  /** Full order of modules and lessons. 409 `structure_outdated` when it no longer matches. */
  setStructure(courseId: string, structure: CourseStructureInput) {
    return apiRequest<CatalogCourse>(endpoints.catalogCourseStructure(courseId), {
      method: 'PUT',
      body: structure,
    });
  },

  /* Modules and lessons ---------------------------------------------------- */

  addModule(courseId: string, title: string) {
    return apiRequest<CatalogModule>(endpoints.catalogCourseModules(courseId), {
      method: 'POST',
      body: {title},
    });
  },

  renameModule(moduleId: string, title: string) {
    return apiRequest<CatalogModule>(endpoints.catalogModule(moduleId), {
      method: 'PATCH',
      body: {title},
    });
  },

  /** Deletes its lessons too. */
  deleteModule(moduleId: string) {
    return apiRequest<void>(endpoints.catalogModule(moduleId), {method: 'DELETE'});
  },

  addLesson(moduleId: string, input: NewLessonInput) {
    return apiRequest<CatalogLesson>(endpoints.catalogModuleLessons(moduleId), {
      method: 'POST',
      body: input,
    });
  },

  /** 409 `survey_has_responses` when answered questions are added, removed or changed kind. */
  updateLesson(lessonId: string, patch: LessonPatch) {
    return apiRequest<CatalogLesson>(endpoints.catalogLesson(lessonId), {
      method: 'PATCH',
      body: patch,
    });
  },

  deleteLesson(lessonId: string) {
    return apiRequest<void>(endpoints.catalogLesson(lessonId), {method: 'DELETE'});
  },

  /* Uploads ---------------------------------------------------------------- */

  /** MP4 ≤ 2 GB → `processing`, then `ready` or `failed` (read the course again to see). */
  uploadVideo(file: File, options: UploadOptions = {}) {
    const {contentType} = UPLOAD_RULES.video;
    return multipartUpload<VideoAsset>(
      async () => {
        const {video, upload} = await apiRequest<VideoUploadStart>(endpoints.videos, {
          method: 'POST',
          body: {filename: file.name, content_type: contentType, size: file.size},
          signal: options.signal,
        });
        return {asset: video, upload};
      },
      file,
      {complete: endpoints.videoComplete, abort: endpoints.videoAbort},
      options,
    );
  },

  /** Encode a `failed` video again. */
  retryVideo(videoId: string) {
    return apiRequest<VideoAsset>(endpoints.videoRetry(videoId), {method: 'POST'});
  },

  /** zip ≤ 500 MB → `validating`, then `ready` (with its version) or `invalid` (with why). */
  uploadScormPackage(file: File, options: UploadOptions = {}) {
    const {contentType} = UPLOAD_RULES.scorm;
    return multipartUpload<ScormPackage>(
      async () => {
        const start = await apiRequest<ScormUploadStart>(endpoints.scormPackages, {
          method: 'POST',
          body: {filename: file.name, content_type: contentType, size: file.size},
          signal: options.signal,
        });
        return {asset: start.scorm_package, upload: start.upload};
      },
      file,
      {complete: endpoints.scormPackageComplete, abort: endpoints.scormPackageAbort},
      options,
    );
  },
};
