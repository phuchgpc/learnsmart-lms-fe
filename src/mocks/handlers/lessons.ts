import {HttpResponse, http} from 'msw';
import type {
  LessonDetail,
  LessonProgress,
  LessonSurvey,
  ScormLaunch,
  VideoProgressInput,
} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {scorm12Defaults} from '@/lib/scorm/model12';
import {scorm2004Defaults} from '@/lib/scorm/model2004';
import {lessonProgressFromCmi} from '@/lib/scorm/status';
import {
  formatDuration2004,
  formatTimespan12,
  parseDuration2004,
  parseTimespan12,
} from '@/lib/scorm/time';
import type {
  LessonProgressRecord,
  LessonRecord,
  ScormAttemptRecord,
  UserRecord,
} from '../data/records';
import {commit, db} from '../db';
import {scormPackageOf, videoOf} from '../lib/assets';
import {apiError, apiPath, nowIso, permissionDenied, readJson, validationError} from '../lib/http';
import {
  courseOfLesson,
  ensureLessonProgress,
  findVisibleLesson,
  isLearner,
  lessonLockedResponse,
  lessonProgressOf,
  syncCertificate,
  touchProgress,
} from '../lib/learning';
import {withUser} from '../lib/session';
import {learnerLessonRequired} from '../lib/courseSettings';

/**
 * Learner lesson API (integration doc §7.4–7.8): lesson page, video position, and the SCORM
 * launch / commit / terminate loop. The "server" keeps the cmi map per learner and lesson.
 */

/** A video counts as watched from 90 % of the furthest point reached (doc §7.7). */
const VIDEO_COMPLETE_RATIO = 0.9;
/** The player reports about every 10 s; a required video may run this far past its furthest point. */
const REQUIRED_VIDEO_SLACK_SECONDS = 15;

const lessonNotFound = () => apiError(404, 'lesson_not_found', 'Không tìm thấy bài học.');

const isSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** `watched_seconds` of the record holds the furthest position (the real backend's max). */
function toVideoProgress(record: LessonProgressRecord | undefined): LessonProgress {
  return {
    status: record?.status ?? 'not_started',
    percent: record?.percent ?? 0,
    last_position_seconds: Math.floor(record?.position_seconds ?? 0),
    max_position_seconds: Math.floor(record?.watched_seconds ?? 0),
  };
}

function surveyPart(userId: string, lesson: LessonRecord): LessonSurvey | null {
  if (!lesson.survey) return null;
  const record = db.surveyResponses.find(r => r.user_id === userId && r.lesson_id === lesson.id);
  const questions = lesson.survey.questions;
  return {
    id: `survey-${lesson.id}`,
    title: lesson.title,
    description: lesson.survey.description,
    questions: questions.map((question, index) => ({
      id: question.id,
      text: question.prompt,
      kind: question.kind === 'multiple' ? 'multi' : question.kind,
      is_required: question.is_required,
      order: index + 1,
      choices: question.options.map(option => ({id: option.id, text: option.label})),
    })),
    submitted_at: record?.submitted_at ?? null,
    answers: record
      ? record.answers.map(answer => ({
          question_id: answer.question_id,
          text: answer.text ?? '',
          choice_ids: answer.option_ids,
        }))
      : null,
    submit_endpoint: `/api/v1${endpoints.lessonSurvey(lesson.id)}`,
  };
}

function toDetail(
  userId: string,
  course: {
    id: string;
    title: string;
    modules: {id: string; title: string; lessons: LessonRecord[]}[];
  },
  lesson: LessonRecord,
): LessonDetail {
  const module = course.modules.find(candidate => candidate.lessons.includes(lesson));
  const record = lessonProgressOf(userId, lesson.id);
  const video = videoOf(lesson);
  const pkg = scormPackageOf(lesson);
  return {
    id: lesson.id,
    title: lesson.title,
    kind: lesson.kind,
    order: lesson.order,
    status: record?.status ?? 'not_started',
    is_required: learnerLessonRequired(userId, course.id, lesson),
    module: {id: module?.id ?? '', title: module?.title ?? ''},
    course: {id: course.id, title: course.title},
    video: video
      ? {
          ready: video.state === 'ready',
          playlist_url: video.playlist_url,
          duration_seconds: video.state === 'ready' ? video.duration_seconds : null,
          resume_position_seconds: Math.floor(record?.position_seconds ?? 0),
          max_position_seconds: Math.floor(record?.watched_seconds ?? 0),
          percent: record?.percent ?? 0,
        }
      : null,
    scorm: pkg?.version
      ? {
          ready: pkg.state === 'ready',
          version: pkg.version === '1.2' ? '1.2' : '2004_3rd',
          mode: record?.status === 'completed' ? 'review' : 'normal',
          percent: record?.percent ?? 0,
          launch_endpoint: `/api/v1${endpoints.scormLaunch(lesson.id)}`,
        }
      : null,
    survey: surveyPart(userId, lesson),
  };
}

/** The attempt of this learner and lesson (created on the first launch). */
function attemptOf(userId: string, lessonId: string) {
  return db.scormAttempts.find(a => a.user_id === userId && a.lesson_id === lessonId);
}

const sessionSeconds = (attempt: ScormAttemptRecord, values: Record<string, string>) => {
  const reported =
    attempt.version === '1.2'
      ? parseTimespan12(values['cmi.core.session_time'] ?? '')
      : parseDuration2004(values['cmi.session_time'] ?? '');
  return reported ?? 0;
};

/** Validates a commit body `{values: {element: string}}`; null when it is malformed. */
async function readValues(request: Request): Promise<Record<string, string> | null> {
  const body = await readJson<{values?: Record<string, unknown>}>(request);
  const values = body.values ?? {};
  if (typeof values !== 'object' || Object.values(values).some(v => typeof v !== 'string')) {
    return null;
  }
  return values as Record<string, string>;
}

/** A commit (or the final one): saves values and updates the lesson's progress. */
async function applyCommit({
  request,
  params,
  user,
  isFinal,
}: {
  request: Request;
  params: {lessonId: string};
  user: UserRecord;
  isFinal: boolean;
}) {
  if (!isLearner(user)) return permissionDenied();
  const found = findVisibleLesson(user, params.lessonId);
  if (!found) return lessonNotFound();
  const locked = lessonLockedResponse(user, found);
  if (locked) return locked;
  if (found.lesson.kind !== 'scorm') {
    return apiError(400, 'lesson_not_scorm', 'Bài học này không phải SCORM.');
  }
  const attempt = attemptOf(user.id, found.lesson.id);
  if (!attempt) {
    return apiError(409, 'scorm_not_playable', 'Hãy mở bài học trước khi lưu tiến độ.');
  }
  const values = await readValues(request);
  if (!values) return validationError({values: ['Dữ liệu SCORM không hợp lệ.']});

  const record = ensureLessonProgress(user.id, found.lesson.id);
  // Review mode (already completed): accepted, nothing is saved (doc §7.5).
  if (record.status !== 'completed') {
    attempt.cmi = {...attempt.cmi, ...values};
    if (isFinal) attempt.total_seconds += sessionSeconds(attempt, values);
    Object.assign(record, lessonProgressFromCmi(attempt.version, attempt.cmi));
    touchProgress(record);
    const course = courseOfLesson(attempt.lesson_id);
    if (course) syncCertificate(user.id, course.id);
    commit();
  }
  return HttpResponse.json({status: record.status, percent: record.percent});
}

export const lessonHandlers = [
  http.get(
    apiPath(endpoints.lesson(':lessonId')),
    withUser<{lessonId: string}>(({params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      const locked = lessonLockedResponse(user, found);
      if (locked) return locked;
      return HttpResponse.json(toDetail(user.id, found.course, found.lesson));
    }),
  ),

  // Video position: tracks the furthest point; completes at 90 % of the duration.
  http.put(
    apiPath(endpoints.lessonProgress(':lessonId')),
    withUser<{lessonId: string}>(async ({params, request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      const locked = lessonLockedResponse(user, found);
      if (locked) return locked;
      const video = videoOf(found.lesson);
      if (found.lesson.kind !== 'video') {
        return apiError(400, 'lesson_not_video', 'Bài học này không phải video.');
      }
      if (video?.state !== 'ready') {
        return apiError(409, 'video_not_ready', 'Video đang được xử lý.');
      }

      const body = await readJson<VideoProgressInput>(request);
      if (!isSeconds(body.position_seconds) || body.position_seconds > 604_800) {
        return validationError({position_seconds: ['Phải là số giây từ 0 đến 604800.']});
      }

      const duration = video.duration_seconds;
      const record = ensureLessonProgress(user.id, found.lesson.id);
      // A required video cannot be skipped through: the position may only run one heartbeat
      // ahead of the furthest point reached (proposed backend rule).
      const reach = learnerLessonRequired(user.id, found.course.id, found.lesson)
        ? record.watched_seconds + REQUIRED_VIDEO_SLACK_SECONDS
        : Infinity;
      const position = Math.min(duration, reach, body.position_seconds);
      record.position_seconds = position;
      record.watched_seconds = Math.max(record.watched_seconds, position);
      if (record.status !== 'completed') {
        const ratio = record.watched_seconds / duration;
        const isDone = ratio >= VIDEO_COMPLETE_RATIO;
        record.status = isDone ? 'completed' : 'in_progress';
        record.percent = isDone ? 100 : Math.floor(ratio * 100);
      }
      touchProgress(record);
      syncCertificate(user.id, found.course.id);
      commit();
      return HttpResponse.json(toVideoProgress(record));
    }),
  ),

  // Opens (or resumes) the learner's attempt: cmi map + the path the iframe loads.
  http.post(
    apiPath(endpoints.scormLaunch(':lessonId')),
    withUser<{lessonId: string}>(({params, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return lessonNotFound();
      const locked = lessonLockedResponse(user, found);
      if (locked) return locked;
      if (found.lesson.kind !== 'scorm') {
        return apiError(400, 'lesson_not_scorm', 'Bài học này không phải SCORM.');
      }
      const pkg = scormPackageOf(found.lesson);
      if (pkg?.state !== 'ready' || !pkg.version) {
        return apiError(409, 'scorm_not_playable', 'Gói SCORM của bài học chưa sẵn sàng.');
      }

      let attempt = attemptOf(user.id, found.lesson.id);
      if (!attempt) {
        attempt = {
          id: `att-${crypto.randomUUID().slice(0, 8)}`,
          user_id: user.id,
          lesson_id: found.lesson.id,
          version: pkg.version,
          token: '',
          cmi: {},
          total_seconds: 0,
          created_at: nowIso(),
        };
        db.scormAttempts.push(attempt);
      }
      const progress = ensureLessonProgress(user.id, found.lesson.id);
      const isReview = progress.status === 'completed';
      if (progress.status === 'not_started') progress.status = 'in_progress';
      touchProgress(progress);
      commit();

      const {cmi, version} = attempt;
      const suspended =
        (cmi['cmi.core.exit'] ?? cmi['cmi.exit']) === 'suspend' ||
        Boolean(cmi['cmi.suspend_data'] || cmi['cmi.core.lesson_location'] || cmi['cmi.location']);
      const common = {
        learner: {id: user.id, name: user.full_name},
        saved: cmi,
        entry: suspended ? ('resume' as const) : ('ab-initio' as const),
      };
      const initial =
        version === '1.2'
          ? scorm12Defaults({
              ...common,
              totalTime: formatTimespan12(attempt.total_seconds),
              masteryScore: '80',
            })
          : scorm2004Defaults({
              ...common,
              totalTime: formatDuration2004(attempt.total_seconds),
              scaledPassingScore: '0.8',
            });
      const launch: ScormLaunch = {
        version: version === '1.2' ? '1.2' : '2004_3rd',
        mode: isReview ? 'review' : 'normal',
        // Every mock package runs one demo package, served as a static file of the SPA origin.
        launch_url: pkg.entry_url,
        cmi: initial,
      };
      return HttpResponse.json(launch);
    }),
  ),

  http.post(
    apiPath(endpoints.scormCommit(':lessonId')),
    withUser<{lessonId: string}>(({params, request, user}) =>
      applyCommit({request, params, user, isFinal: false}),
    ),
  ),
  http.post(
    apiPath(endpoints.scormTerminate(':lessonId')),
    withUser<{lessonId: string}>(({params, request, user}) =>
      applyCommit({request, params, user, isFinal: true}),
    ),
  ),
];
