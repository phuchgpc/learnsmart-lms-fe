import type {ScormPackage, VideoAsset} from '@/features/admin-catalog/model/types';
import type {LessonRecord, ScormPackageRecord, VideoRecord} from '../data/records';
import {db} from '../db';

/**
 * Uploaded videos and SCORM packages. Encoding and validation finish in the background: a
 * record waits in `processing` / `validating` until `settles_at`, then takes its outcome the
 * next time anything reads it.
 */

/** How long the "background work" takes (tests set these to 0). */
export const mockTiming = {
  videoProcessingMs: 8000,
  scormValidationMs: 3000,
};

function settleVideo(video: VideoRecord): VideoRecord {
  if (video.state === 'processing' && video.settles_at !== undefined) {
    if (Date.now() >= video.settles_at) {
      video.state = 'ready';
      delete video.settles_at;
    }
  }
  return video;
}

function settlePackage(pkg: ScormPackageRecord): ScormPackageRecord {
  if (pkg.state === 'validating' && pkg.settles_at !== undefined && pkg.outcome) {
    if (Date.now() >= pkg.settles_at) {
      pkg.state = pkg.outcome.error ? 'invalid' : 'ready';
      pkg.version = pkg.outcome.version;
      pkg.error = pkg.outcome.error;
      delete pkg.settles_at;
      delete pkg.outcome;
    }
  }
  return pkg;
}

export function findVideo(videoId: string | undefined): VideoRecord | undefined {
  const video = videoId ? db.videos.find(candidate => candidate.id === videoId) : undefined;
  return video && settleVideo(video);
}

export function findScormPackage(packageId: string | undefined): ScormPackageRecord | undefined {
  const pkg = packageId
    ? db.scormPackages.find(candidate => candidate.id === packageId)
    : undefined;
  return pkg && settlePackage(pkg);
}

export const videoOf = (lesson: LessonRecord) =>
  lesson.kind === 'video' ? findVideo(lesson.video_id) : undefined;

export const scormPackageOf = (lesson: LessonRecord) =>
  lesson.kind === 'scorm' ? findScormPackage(lesson.scorm_package_id) : undefined;

export const toVideoAsset = (video: VideoRecord): VideoAsset => ({
  id: video.id,
  original_name: video.original_name,
  size_bytes: video.size_bytes,
  state: video.state,
  duration_seconds: video.state === 'ready' ? video.duration_seconds : null,
  error: video.error,
  created_at: video.created_at,
});

export const toScormPackage = (pkg: ScormPackageRecord): ScormPackage => ({
  id: pkg.id,
  original_name: pkg.original_name,
  size_bytes: pkg.size_bytes,
  state: pkg.state,
  version: pkg.version,
  error: pkg.error,
  created_at: pkg.created_at,
});
