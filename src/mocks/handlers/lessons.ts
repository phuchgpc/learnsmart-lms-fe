import {HttpResponse, http} from 'msw';
import type {
  LessonDetail,
  LessonProgress,
  ScormLaunch,
  VideoProgressInput,
} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {
  SCORM_TOKEN_HEADER,
  type ScormAttemptState,
  type ScormCommitResult,
} from '@/lib/scorm/protocol';
import type {CommitPayload} from '@/lib/scorm/runtime';
import {lessonProgressFromCmi} from '@/lib/scorm/status';
import {
  formatDuration2004,
  formatTimespan12,
  parseDuration2004,
  parseTimespan12,
} from '@/lib/scorm/time';
import type {LessonProgressRecord, LessonRecord, ScormAttemptRecord} from '../data/records';
import {commit, db, findUser} from '../db';
import {scormPackageOf, videoOf} from '../lib/assets';
import {apiError, apiPath, nowIso, permissionDenied, readJson, validationError} from '../lib/http';
import {
  courseOfLesson,
  ensureLessonProgress,
  findVisibleLesson,
  isLearner,
  lessonProgressOf,
  syncCertificate,
  touchProgress,
} from '../lib/learning';
import {withUser} from '../lib/session';

/**
 * Phase 2 (proposed API, docs/phase2-api-de-xuat.md): lesson content, video progress and the
 * SCORM launch / attempt / commit loop.
 */

/** A video counts as watched from 90% (seeking does not count). */
const VIDEO_COMPLETE_RATIO = 0.9;
const LAUNCH_TTL_MS = 4 * 60 * 60 * 1000;

/** The SPA's origin: the mock serves the player page itself (the real backend hosts it). */
const appOrigin = () => (typeof location === 'undefined' ? 'http://localhost' : location.origin);

const lessonNotFound = () => apiError(404, 'lesson_not_found', 'Không tìm thấy bài học.');

function toProgress(record: LessonProgressRecord | undefined): LessonProgress {
  return {
    status: record?.status ?? 'not_started',
    percent: record?.percent ?? 0,
    position_seconds: record?.position_seconds ?? 0,
  };
}

function toDetail(userId: string, courseId: string, lesson: LessonRecord): LessonDetail {
  const progress = toProgress(lessonProgressOf(userId, lesson.id));
  const video = videoOf(lesson);
  const isReady = video?.state === 'ready';
  const pkg = scormPackageOf(lesson);
  return {
    id: lesson.id,
    course_id: courseId,
    title: lesson.title,
    kind: lesson.kind,
    status: progress.status,
    percent: progress.percent,
    video: video
      ? {
          // An upload still in progress looks like encoding to learners.
          state: video.state === 'uploading' ? 'processing' : video.state,
          duration_seconds: isReady ? video.duration_seconds : null,
          playlist_url: isReady ? video.playlist_url : null,
          poster_url: video.poster_url,
          position_seconds: progress.position_seconds,
        }
      : null,
    scorm: pkg?.version ? {version: pkg.version} : null,
    survey: lesson.survey
      ? {...lesson.survey, response: surveyResponseOf(userId, lesson.id)}
      : null,
  };
}

function surveyResponseOf(userId: string, lessonId: string) {
  const record = db.surveyResponses.find(r => r.user_id === userId && r.lesson_id === lessonId);
  return record ? {submitted_at: record.submitted_at, answers: record.answers} : null;
}

const isSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Attempt named in the URL, when the player's token matches. */
function attemptFor(request: Request, attemptId: string): ScormAttemptRecord | null {
  const attempt = db.scormAttempts.find(candidate => candidate.id === attemptId);
  const token = request.headers.get(SCORM_TOKEN_HEADER);
  return attempt && token === attempt.token ? attempt : null;
}

const invalidAttempt = () =>
  apiError(401, 'scorm_session_invalid', 'Phiên học đã hết hạn. Hãy mở lại bài học.');

function lessonOfAttempt(attempt: ScormAttemptRecord): LessonRecord | undefined {
  return db.courses
    .flatMap(course => course.modules.flatMap(module => module.lessons))
    .find(lesson => lesson.id === attempt.lesson_id);
}

const sessionSeconds = (payload: CommitPayload) => {
  const reported =
    payload.version === '1.2'
      ? parseTimespan12(payload.cmi['cmi.core.session_time'] ?? '')
      : parseDuration2004(payload.cmi['cmi.session_time'] ?? '');
  return reported ?? payload.elapsed_seconds;
};

export const lessonHandlers = [
  http.get(
    apiPath(endpoints.lesson(':lessonId')),
    withUser<{lessonId: string}>(({params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      return HttpResponse.json(toDetail(user.id, found.course.id, found.lesson));
    }),
  ),

  // Video heartbeat: position + newly watched seconds; completes at 90% watched.
  http.post(
    apiPath(endpoints.lessonProgress(':lessonId')),
    withUser<{lessonId: string}>(async ({params, request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      const video = videoOf(found.lesson);
      if (found.lesson.kind !== 'video') {
        return apiError(400, 'lesson_not_video', 'Bài học này không phải video.');
      }
      if (video?.state !== 'ready') {
        return apiError(409, 'video_not_ready', 'Video đang được xử lý.');
      }

      const body = await readJson<VideoProgressInput>(request);
      const errors: Record<string, string[]> = {};
      for (const field of ['position_seconds', 'watched_seconds', 'duration_seconds'] as const) {
        if (!isSeconds(body[field])) errors[field] = ['Phải là số giây không âm.'];
      }
      if (Object.keys(errors).length) return validationError(errors);

      const duration = video.duration_seconds;
      const record = ensureLessonProgress(user.id, found.lesson.id);
      record.watched_seconds = Math.min(
        duration,
        record.watched_seconds + Math.min(body.watched_seconds as number, duration),
      );
      record.position_seconds = Math.min(duration, body.position_seconds as number);
      if (record.status !== 'completed') {
        const ratio = record.watched_seconds / duration;
        const isDone = ratio >= VIDEO_COMPLETE_RATIO;
        record.status = isDone ? 'completed' : 'in_progress';
        record.percent = isDone ? 100 : Math.floor(ratio * 100);
      }
      // Finished videos start from the beginning next time.
      if (record.status === 'completed' && record.position_seconds >= duration - 1) {
        record.position_seconds = 0;
      }
      touchProgress(record);
      syncCertificate(user.id, found.course.id);
      commit();
      return HttpResponse.json(toProgress(record));
    }),
  ),

  // Creates (or reuses) the learner's attempt and returns the player URL with a fresh token.
  http.post(
    apiPath(endpoints.scormLaunch(':lessonId')),
    withUser<{lessonId: string}>(({params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      if (found.lesson.kind !== 'scorm') {
        return apiError(400, 'lesson_not_scorm', 'Bài học này không phải SCORM.');
      }
      const scorm = scormPackageOf(found.lesson);
      if (scorm?.state !== 'ready' || !scorm.version) {
        return apiError(409, 'scorm_not_ready', 'Gói SCORM của bài học chưa sẵn sàng.');
      }

      let attempt = db.scormAttempts.find(
        candidate => candidate.user_id === user.id && candidate.lesson_id === found.lesson.id,
      );
      if (!attempt) {
        attempt = {
          id: `att-${crypto.randomUUID().slice(0, 8)}`,
          user_id: user.id,
          lesson_id: found.lesson.id,
          version: scorm.version,
          token: '',
          cmi: {},
          total_seconds: 0,
          created_at: nowIso(),
        };
        db.scormAttempts.push(attempt);
      }
      attempt.token = crypto.randomUUID();

      const progress = ensureLessonProgress(user.id, found.lesson.id);
      if (progress.status === 'not_started') progress.status = 'in_progress';
      touchProgress(progress);
      commit();

      const playerUrl = new URL('/scorm-player/index.html', appOrigin());
      playerUrl.searchParams.set('attempt', attempt.id);
      playerUrl.searchParams.set('token', attempt.token);
      const launch: ScormLaunch = {
        attempt_id: attempt.id,
        player_url: playerUrl.href,
        expires_at: new Date(Date.now() + LAUNCH_TTL_MS).toISOString(),
      };
      return HttpResponse.json(launch);
    }),
  ),

  // Player start-up (token auth): learner, saved data and the package entry.
  http.get(apiPath(endpoints.scormAttempt(':attemptId')), ({params, request}) => {
    const attempt = attemptFor(request, String(params.attemptId));
    const lesson = attempt && lessonOfAttempt(attempt);
    const learner = attempt && findUser(attempt.user_id);
    const pkg = lesson && scormPackageOf(lesson);
    if (!attempt || !pkg || !learner) return invalidAttempt();

    const {cmi, version} = attempt;
    const suspended =
      (cmi['cmi.core.exit'] ?? cmi['cmi.exit']) === 'suspend' ||
      Boolean(cmi['cmi.suspend_data'] || cmi['cmi.core.lesson_location'] || cmi['cmi.location']);
    const state: ScormAttemptState = {
      attempt_id: attempt.id,
      version,
      entry_url: pkg.entry_url,
      learner: {id: learner.id, name: learner.full_name},
      entry: suspended ? 'resume' : 'ab-initio',
      total_time:
        version === '1.2'
          ? formatTimespan12(attempt.total_seconds)
          : formatDuration2004(attempt.total_seconds),
      cmi,
      passing_score: version === '1.2' ? '80' : '0.8',
      parent_origin: appOrigin(),
    };
    return HttpResponse.json(state);
  }),

  // Player commit (token auth): saves the data and updates the lesson's progress.
  http.post(apiPath(endpoints.scormCommit(':attemptId')), async ({params, request}) => {
    const attempt = attemptFor(request, String(params.attemptId));
    if (!attempt) return invalidAttempt();
    const payload = await readJson<CommitPayload>(request);
    const cmi = payload.cmi;
    if (
      !cmi ||
      typeof cmi !== 'object' ||
      Object.values(cmi).some(value => typeof value !== 'string')
    ) {
      return validationError({cmi: ['Dữ liệu SCORM không hợp lệ.']});
    }

    attempt.cmi = {...attempt.cmi, ...cmi};
    if (payload.is_final) {
      attempt.total_seconds += sessionSeconds({
        version: attempt.version,
        cmi,
        elapsed_seconds: isSeconds(payload.elapsed_seconds) ? payload.elapsed_seconds : 0,
        is_final: true,
      });
    }

    const record = ensureLessonProgress(attempt.user_id, attempt.lesson_id);
    if (record.status !== 'completed') {
      Object.assign(record, lessonProgressFromCmi(attempt.version, attempt.cmi));
    }
    touchProgress(record);
    const course = courseOfLesson(attempt.lesson_id);
    if (course) syncCertificate(attempt.user_id, course.id);
    commit();
    const result: ScormCommitResult = {status: record.status, percent: record.percent};
    return HttpResponse.json(result);
  }),
];
