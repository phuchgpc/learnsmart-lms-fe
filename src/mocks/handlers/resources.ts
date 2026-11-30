import {HttpResponse, http} from 'msw';
import {
  RESOURCE_STATUSES,
  RESOURCE_USAGES,
  UPLOAD_KINDS,
  type CatalogResource,
  type ResourceState,
  type ResourceStatus,
  type ResourceUsageFilter,
  type UploadKind,
} from '@/features/admin-catalog/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {ScormPackageRecord, UserRecord, VideoRecord} from '../data/records';
import {commit, db, findUser} from '../db';
import {findScormPackage, findVideo} from '../lib/assets';
import {canDeleteUpload, isCourseAdmin, lessonsUsing, withCatalog} from '../lib/catalogAccess';
import {
  apiError,
  apiPath,
  matches,
  noContent,
  paginate,
  permissionDenied,
  queryParams,
  validationError,
} from '../lib/http';

/**
 * Resource library (item 22, proposed catalog API §6): every finished video and SCORM
 * package, shared by all catalog managers. Deleting needs the uploader or a master admin, and
 * no lesson may still use the file.
 */

const STATUS_OF: Record<ResourceState, ResourceStatus> = {
  ready: 'ready',
  processing: 'processing',
  validating: 'processing',
  failed: 'error',
  invalid: 'error',
};

type Upload = {kind: 'video'; record: VideoRecord} | {kind: 'scorm'; record: ScormPackageRecord};

/** Every upload, settled, except the ones still uploading (not in the library yet). */
function finishedUploads(): Upload[] {
  const videos = db.videos
    .map(video => findVideo(video.id))
    .filter((video): video is VideoRecord => Boolean(video))
    .map(record => ({kind: 'video' as const, record}));
  const packages = db.scormPackages
    .map(pkg => findScormPackage(pkg.id))
    .filter((pkg): pkg is ScormPackageRecord => Boolean(pkg))
    .map(record => ({kind: 'scorm' as const, record}));
  return [...videos, ...packages].filter(upload => upload.record.state !== 'uploading');
}

function toResource(upload: Upload, user: UserRecord): CatalogResource {
  const {record} = upload;
  const uploader = findUser(record.uploaded_by);
  return {
    id: record.id,
    kind: upload.kind,
    original_name: record.original_name,
    size_bytes: record.size_bytes,
    state: record.state as ResourceState,
    duration_seconds:
      upload.kind === 'video' && upload.record.state === 'ready'
        ? upload.record.duration_seconds
        : null,
    version: upload.kind === 'scorm' ? upload.record.version : null,
    error: record.error,
    uploaded_by: {id: record.uploaded_by, full_name: uploader?.full_name ?? 'Tài khoản đã xoá'},
    created_at: record.created_at,
    usages: lessonsUsing(record.id).map(({course, lesson}) => ({
      course: {
        id: course.id,
        title: course.title,
        status: course.published_at ? 'published' : 'draft',
      },
      lesson: {id: lesson.id, title: lesson.title},
      can_manage: Boolean(user.is_master_admin) || isCourseAdmin(user, course.id),
    })),
    can_delete: canDeleteUpload(user, record),
  };
}

const newestFirst = (a: Upload, b: Upload) =>
  b.record.created_at.localeCompare(a.record.created_at) ||
  a.record.original_name.localeCompare(b.record.original_name, 'vi');

/** The query value if it is one of `allowed` (null when absent, undefined when invalid). */
function readChoice<T extends string>(value: string | null, allowed: readonly T[]) {
  if (!value) return null;
  return (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function deleteUpload(kind: UploadKind, id: string, user: UserRecord) {
  const upload = finishedUploads().find(item => item.kind === kind && item.record.id === id);
  if (!upload) {
    return kind === 'video'
      ? apiError(404, 'video_not_found', 'Không tìm thấy video.')
      : apiError(404, 'scorm_package_not_found', 'Không tìm thấy gói SCORM.');
  }
  if (!canDeleteUpload(user, upload.record)) {
    return permissionDenied('Chỉ người tải lên hoặc master admin mới xoá được tệp này.');
  }
  const lessons = lessonsUsing(id).length;
  if (lessons > 0) {
    return apiError(
      409,
      'resource_in_use',
      `Tệp đang được dùng ở ${lessons} bài học. Hãy gắn tệp khác cho các bài đó trước.`,
    );
  }
  if (kind === 'video') db.videos = db.videos.filter(video => video.id !== id);
  else db.scormPackages = db.scormPackages.filter(pkg => pkg.id !== id);
  commit();
  return noContent();
}

export const resourceHandlers = [
  http.get(
    apiPath(endpoints.catalogResources),
    withCatalog(({request, user}) => {
      const query = queryParams(request);
      const kind = readChoice(query.get('kind'), UPLOAD_KINDS);
      const status = readChoice(query.get('status'), RESOURCE_STATUSES);
      const usage = readChoice<ResourceUsageFilter>(query.get('usage'), RESOURCE_USAGES);
      const errors: Record<string, string[]> = {};
      if (kind === undefined) errors.kind = ['Loại tệp không hợp lệ.'];
      if (status === undefined) errors.status = ['Trạng thái không hợp lệ.'];
      if (usage === undefined) errors.usage = ['Giá trị không hợp lệ.'];
      if (Object.keys(errors).length) return validationError(errors);

      const resources = finishedUploads()
        .filter(upload => !kind || upload.kind === kind)
        .filter(upload => !status || STATUS_OF[upload.record.state as ResourceState] === status)
        .filter(upload => matches(query.get('search'), upload.record.original_name))
        .filter(
          upload => !usage || lessonsUsing(upload.record.id).length > 0 === (usage === 'used'),
        )
        .sort(newestFirst)
        .map(upload => toResource(upload, user));
      return paginate(request, resources);
    }),
  ),

  http.delete(
    apiPath(endpoints.video(':id')),
    withCatalog<{id: string}>(({params, user}) => deleteUpload('video', params.id, user)),
  ),

  http.delete(
    apiPath(endpoints.scormPackage(':id')),
    withCatalog<{id: string}>(({params, user}) => deleteUpload('scorm', params.id, user)),
  ),

  // Mock: every video streams the public demo; the real API signs a short-lived playlist URL.
  http.get(
    apiPath(endpoints.videoPreview(':id')),
    withCatalog<{id: string}>(({params}) => {
      const video = findVideo(params.id);
      if (!video || video.state === 'uploading') {
        return apiError(404, 'video_not_found', 'Không tìm thấy video.');
      }
      if (video.state !== 'ready') {
        return apiError(409, 'video_not_ready', 'Video chưa xử lý xong, chưa xem trước được.');
      }
      return HttpResponse.json({playlist_url: video.playlist_url, poster_url: video.poster_url});
    }),
  ),
];
