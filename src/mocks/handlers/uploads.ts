import {HttpResponse, http} from 'msw';
import {UPLOAD_RULES, type UploadKind} from '@/features/admin-catalog/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {ScormPackageRecord, UserRecord, VideoRecord} from '../data/records';
import {DEMO_SCORM_ENTRY, DEMO_VIDEO} from '../data/seed';
import {commit, db, newId} from '../db';
import {findScormPackage, findVideo, mockTiming, toScormPackage, toVideoAsset} from '../lib/assets';
import {canUseUpload, withCatalog} from '../lib/catalogAccess';
import {apiError, apiPath, noContent, nowIso, readJson, throttled} from '../lib/http';
import {hit} from '../lib/throttle';
import {inspectScormZip} from '../lib/zip';

/**
 * Video and SCORM uploads (proposed catalog API §4): presigned multipart straight to R2, then
 * background encoding (video) or validation (SCORM). Both kinds share one protocol.
 */
const R2_MULTIPART_BASE = 'https://r2.mock.learnsmart.local/multipart';
/** Real R2 parts are 5 MiB–5 GiB; the backend picks the size. */
const PART_SIZE = 8 * 1024 * 1024;

/** Bytes received per upload (memory only: an upload does not survive a reload). */
const receivedParts = new Map<string, Map<number, Blob>>();

const etagOf = (id: string, part: number, size: number) => `"${id}-${part}-${size}"`;

interface StartBody {
  filename: string;
  content_type: string;
  size: number;
}

const ERRORS: Record<UploadKind, {type: string; tooLarge: string}> = {
  video: {type: 'Chỉ nhận video MP4.', tooLarge: 'Video vượt quá 2 GB.'},
  scorm: {type: 'Chỉ nhận gói SCORM dạng .zip.', tooLarge: 'Gói SCORM vượt quá 500 MB.'},
};

function checkStart(kind: UploadKind, body: Partial<StartBody>) {
  const rules = UPLOAD_RULES[kind];
  const extension = (body.filename ?? '').split('.').pop()?.toLowerCase();
  if (extension !== rules.extension || body.content_type !== rules.contentType) {
    return apiError(400, 'file_type_not_allowed', ERRORS[kind].type);
  }
  const size = body.size ?? 0;
  if (!(size > 0)) return apiError(400, 'empty_file', 'Tệp rỗng.');
  if (size > rules.maxBytes) return apiError(400, 'file_too_large', ERRORS[kind].tooLarge);
  return null;
}

function multipartTicket(id: string, size: number) {
  receivedParts.set(id, new Map());
  const count = Math.max(1, Math.ceil(size / PART_SIZE));
  return {
    part_size: PART_SIZE,
    parts: Array.from({length: count}, (_, index) => ({
      part_number: index + 1,
      url: `${R2_MULTIPART_BASE}/${id}/${index + 1}`,
    })),
  };
}

/** The parts in order, when every expected part arrived with the ETag R2 gave it. */
function assembled(id: string, expected: number, parts: unknown): Blob | null {
  const received = receivedParts.get(id);
  if (!received || !Array.isArray(parts) || parts.length !== expected) return null;
  const blobs: Blob[] = [];
  for (let number = 1; number <= expected; number++) {
    const blob = received.get(number);
    const sent = parts.find(
      (part: {part_number?: unknown}) => part && part.part_number === number,
    ) as {etag?: unknown} | undefined;
    if (!blob || sent?.etag !== etagOf(id, number, blob.size)) return null;
    blobs.push(blob);
  }
  return new Blob(blobs);
}

const uploadIncomplete = () =>
  apiError(400, 'upload_incomplete', 'Chưa tải lên đủ các phần của tệp. Hãy thử tải lại.');
const alreadyCompleted = () =>
  apiError(409, 'upload_already_completed', 'Tệp đã tải lên xong, không huỷ được nữa.');

type Finder<T> = (id: string) => T | undefined;

/** The upload behind `:id` if this user may see it (404 otherwise). */
function visible<T extends {id: string; uploaded_by: string}>(
  find: Finder<T>,
  id: string,
  user: UserRecord,
) {
  const record = find(id);
  return record && canUseUpload(user, record) ? record : undefined;
}

const videoNotFound = () => apiError(404, 'video_not_found', 'Không tìm thấy video.');
const packageNotFound = () => apiError(404, 'scorm_package_not_found', 'Không tìm thấy gói SCORM.');

export const uploadHandlers = [
  // Stand-in for presigned R2 UploadPart URLs: no Authorization header; answers with an ETag.
  http.put(`${R2_MULTIPART_BASE}/:id/:part`, async ({request, params}) => {
    const received = receivedParts.get(String(params.id));
    if (!received) return new HttpResponse(null, {status: 404});
    const number = Number(params.part);
    const blob = await request.blob();
    received.set(number, blob);
    return new HttpResponse(null, {
      status: 200,
      headers: {
        ETag: etagOf(String(params.id), number, blob.size),
        'Access-Control-Expose-Headers': 'ETag',
      },
    });
  }),

  /* Videos ---------------------------------------------------------------- */

  http.post(
    apiPath(endpoints.videos),
    withCatalog(async ({request, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const body = await readJson<StartBody>(request);
      const problem = checkStart('video', body);
      if (problem) return problem;
      const video: VideoRecord = {
        id: newId('v'),
        original_name: body.filename as string,
        size_bytes: body.size as number,
        state: 'uploading',
        ...DEMO_VIDEO,
        error: null,
        uploaded_by: user.id,
        created_at: nowIso(),
      };
      db.videos.push(video);
      commit();
      return HttpResponse.json(
        {video: toVideoAsset(video), upload: multipartTicket(video.id, video.size_bytes)},
        {status: 201},
      );
    }),
  ),

  http.get(
    apiPath(endpoints.video(':id')),
    withCatalog<{id: string}>(({params, user}) => {
      const video = visible(findVideo, params.id, user);
      return video ? HttpResponse.json(toVideoAsset(video)) : videoNotFound();
    }),
  ),

  http.post(
    apiPath(endpoints.videoComplete(':id')),
    withCatalog<{id: string}>(async ({request, params, user}) => {
      const video = visible(findVideo, params.id, user);
      if (!video) return videoNotFound();
      if (video.state !== 'uploading') return alreadyCompleted();
      const {parts} = await readJson<{parts: unknown}>(request);
      const expected = Math.max(1, Math.ceil(video.size_bytes / PART_SIZE));
      const file = assembled(video.id, expected, parts);
      if (!file || file.size !== video.size_bytes) return uploadIncomplete();
      receivedParts.delete(video.id);
      // Every mock video "encodes" into the demo stream.
      video.state = 'processing';
      video.settles_at = Date.now() + mockTiming.videoProcessingMs;
      commit();
      return HttpResponse.json(toVideoAsset(findVideo(video.id) ?? video));
    }),
  ),

  http.post(
    apiPath(endpoints.videoAbort(':id')),
    withCatalog<{id: string}>(({params, user}) => {
      const video = visible(findVideo, params.id, user);
      if (!video) return videoNotFound();
      if (video.state !== 'uploading') return alreadyCompleted();
      receivedParts.delete(video.id);
      db.videos = db.videos.filter(candidate => candidate !== video);
      commit();
      return noContent();
    }),
  ),

  http.post(
    apiPath(endpoints.videoRetry(':id')),
    withCatalog<{id: string}>(({params, user}) => {
      const video = visible(findVideo, params.id, user);
      if (!video) return videoNotFound();
      if (video.state !== 'failed') {
        return apiError(409, 'video_not_failed', 'Chỉ xử lý lại được video bị lỗi.');
      }
      video.state = 'processing';
      video.error = null;
      video.settles_at = Date.now() + mockTiming.videoProcessingMs;
      commit();
      return HttpResponse.json(toVideoAsset(findVideo(video.id) ?? video));
    }),
  ),

  /* SCORM packages -------------------------------------------------------- */

  http.post(
    apiPath(endpoints.scormPackages),
    withCatalog(async ({request, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const body = await readJson<StartBody>(request);
      const problem = checkStart('scorm', body);
      if (problem) return problem;
      const pkg: ScormPackageRecord = {
        id: newId('s'),
        original_name: body.filename as string,
        size_bytes: body.size as number,
        state: 'uploading',
        version: null,
        entry_url: DEMO_SCORM_ENTRY,
        error: null,
        uploaded_by: user.id,
        created_at: nowIso(),
      };
      db.scormPackages.push(pkg);
      commit();
      return HttpResponse.json(
        {scorm_package: toScormPackage(pkg), upload: multipartTicket(pkg.id, pkg.size_bytes)},
        {status: 201},
      );
    }),
  ),

  http.get(
    apiPath(endpoints.scormPackage(':id')),
    withCatalog<{id: string}>(({params, user}) => {
      const pkg = visible(findScormPackage, params.id, user);
      return pkg ? HttpResponse.json(toScormPackage(pkg)) : packageNotFound();
    }),
  ),

  http.post(
    apiPath(endpoints.scormPackageComplete(':id')),
    withCatalog<{id: string}>(async ({request, params, user}) => {
      const pkg = visible(findScormPackage, params.id, user);
      if (!pkg) return packageNotFound();
      if (pkg.state !== 'uploading') return alreadyCompleted();
      const {parts} = await readJson<{parts: unknown}>(request);
      const expected = Math.max(1, Math.ceil(pkg.size_bytes / PART_SIZE));
      const file = assembled(pkg.id, expected, parts);
      if (!file || file.size !== pkg.size_bytes) return uploadIncomplete();
      receivedParts.delete(pkg.id);
      // The real package is checked; every valid one then runs the demo package.
      pkg.state = 'validating';
      pkg.outcome = await inspectScormZip(file);
      pkg.settles_at = Date.now() + mockTiming.scormValidationMs;
      commit();
      return HttpResponse.json(toScormPackage(findScormPackage(pkg.id) ?? pkg));
    }),
  ),

  http.post(
    apiPath(endpoints.scormPackageAbort(':id')),
    withCatalog<{id: string}>(({params, user}) => {
      const pkg = visible(findScormPackage, params.id, user);
      if (!pkg) return packageNotFound();
      if (pkg.state !== 'uploading') return alreadyCompleted();
      receivedParts.delete(pkg.id);
      db.scormPackages = db.scormPackages.filter(candidate => candidate !== pkg);
      commit();
      return noContent();
    }),
  ),
];
