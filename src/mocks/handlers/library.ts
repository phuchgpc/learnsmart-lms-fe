import {HttpResponse, http} from 'msw';
import {
  LIBRARY_UPLOAD_RULES,
  type LibraryFile,
  type LibraryFileType,
} from '@/features/admin-library/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {GroupRecord, LibraryRecord, UserRecord} from '../data/records';
import {commit, db, findUser, isCourseAdminOf, isGroupAdminOf, newId} from '../db';
import {resolveGroup} from '../lib/groupAccess';
import {
  apiError,
  apiPath,
  matches,
  noContent,
  nowIso,
  paginate,
  permissionDenied,
  queryParams,
  readJson,
  throttled,
} from '../lib/http';
import {withUser} from '../lib/session';
import {hit} from '../lib/throttle';

/** Group library (integration doc §8.5), including the presigned R2 upload. */
const R2_UPLOAD_BASE = 'https://r2.mock.learnsmart.local/upload';

const TYPE_GROUPS: Record<LibraryFileType, RegExp> = {
  pdf: /pdf/,
  word: /msword|wordprocessingml/,
  excel: /ms-excel|spreadsheetml/,
  powerpoint: /ms-powerpoint|presentationml/,
  image: /^image\//,
};

/** The group admin and the group's course admin manage every file of the group's library. */
const canManageLibrary = (group: GroupRecord, user: UserRecord) =>
  isGroupAdminOf(group, user.id) || isCourseAdminOf(group, user.id);

function toFile(record: LibraryRecord, user: UserRecord): LibraryFile {
  const uploader = findUser(record.uploaded_by);
  const group = db.groups.find(g => g.id === record.group_id);
  return {
    id: record.id,
    original_name: record.original_name,
    content_type: record.content_type,
    size_bytes: record.size_bytes,
    uploaded_by: {id: record.uploaded_by, full_name: uploader?.full_name ?? ''},
    can_delete: record.uploaded_by === user.id || Boolean(group && canManageLibrary(group, user)),
    created_at: record.created_at,
  };
}

function findFile(groupId: string, fileId: string) {
  return db.library.find(file => file.id === fileId && file.group_id === groupId);
}

const fileNotFound = () => apiError(404, 'file_not_found', 'Không tìm thấy tệp.');

function checkUpload(filename: string, contentType: string, size: number) {
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  const expected = (LIBRARY_UPLOAD_RULES.contentTypes as Record<string, string>)[extension];
  if (!expected || expected !== contentType) {
    return apiError(400, 'file_type_not_allowed', 'Định dạng tệp không được hỗ trợ.');
  }
  if (size <= 0) return apiError(400, 'empty_file', 'Tệp rỗng.');
  if (size > LIBRARY_UPLOAD_RULES.maxBytes) {
    return apiError(400, 'file_too_large', 'Tệp vượt quá 50 MB.');
  }
  return null;
}

export const libraryHandlers = [
  http.get(
    apiPath(endpoints.library(':groupId')),
    withUser<{groupId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const query = queryParams(request);
      const type = query.get('type') as LibraryFileType | null;
      const files = db.library
        .filter(file => file.group_id === group.id && file.state === 'ready')
        .filter(file => !type || TYPE_GROUPS[type]?.test(file.content_type))
        .filter(file => matches(query.get('search'), file.original_name))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(file => toFile(file, user));
      return paginate(request, files);
    }),
  ),

  http.post(
    apiPath(endpoints.libraryUploadUrl(':groupId')),
    withUser<{groupId: string}>(async ({request, params, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const body = await readJson<{filename: string; content_type: string; size: number}>(request);
      const problem = checkUpload(body.filename ?? '', body.content_type ?? '', body.size ?? 0);
      if (problem) return problem;

      const record: LibraryRecord = {
        id: newId('f'),
        group_id: group.id,
        original_name: body.filename as string,
        content_type: body.content_type as string,
        size_bytes: 0,
        uploaded_by: user.id,
        created_at: nowIso(),
        state: 'pending',
      };
      db.library.push(record);
      commit();
      return HttpResponse.json(
        {
          id: record.id,
          upload_url: `${R2_UPLOAD_BASE}/${record.id}`,
          method: 'PUT',
          headers: {'Content-Type': record.content_type},
        },
        {status: 201},
      );
    }),
  ),

  // Stand-in for the presigned R2 URL (no Authorization header, Content-Type must match).
  http.put(`${R2_UPLOAD_BASE}/:fileId`, async ({request, params}) => {
    const record = db.library.find(file => file.id === params.fileId);
    if (!record) return new HttpResponse(null, {status: 404});
    if (request.headers.get('Content-Type') !== record.content_type) {
      return new HttpResponse(null, {status: 403});
    }
    const blob = await request.blob();
    record.size_bytes = blob.size;
    record.blob_url = URL.createObjectURL(blob);
    return new HttpResponse(null, {status: 200});
  }),

  http.post(
    apiPath(endpoints.libraryConfirm(':groupId', ':fileId')),
    withUser<{groupId: string; fileId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const record = findFile(group.id, params.fileId);
      if (!record) return fileNotFound();
      if (!record.blob_url) {
        return apiError(400, 'upload_not_found', 'Chưa tải tệp lên xong.');
      }
      const problem = checkUpload(record.original_name, record.content_type, record.size_bytes);
      if (problem) return problem;
      record.state = 'ready';
      commit();
      return HttpResponse.json(toFile(record, user));
    }),
  ),

  http.get(
    apiPath(endpoints.libraryDownload(':groupId', ':fileId')),
    withUser<{groupId: string; fileId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const record = findFile(group.id, params.fileId);
      if (!record || record.state !== 'ready') return fileNotFound();
      // Seed files have no bytes: hand out a small text placeholder instead.
      const url =
        record.blob_url ??
        URL.createObjectURL(
          new Blob([`Tệp mẫu của bản giả lập: ${record.original_name}`], {type: 'text/plain'}),
        );
      return HttpResponse.json({url, expires_in: 300});
    }),
  ),

  http.delete(
    apiPath(endpoints.libraryFile(':groupId', ':fileId')),
    withUser<{groupId: string; fileId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'member');
      if (error) return error;
      const record = findFile(group.id, params.fileId);
      if (!record) return fileNotFound();
      if (record.uploaded_by !== user.id && !canManageLibrary(group, user)) {
        return permissionDenied('Chỉ người tải lên hoặc admin của lớp mới được xoá tệp.');
      }
      db.library = db.library.filter(file => file !== record);
      commit();
      return noContent();
    }),
  ),
];
