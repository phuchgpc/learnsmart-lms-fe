/**
 * Contract tests: the app's real API layer (authFetch, OAuth, feature APIs) against the mock
 * backend, run in Node. They check that both follow docs/LMS-frontend-integration.md.
 */
import {setupServer} from 'msw/node';
import {afterAll, afterEach, beforeAll, describe, expect, it} from 'vitest';
import {reportsApi} from '@/features/admin-dashboard/api/reportsApi';
import {groupsApi} from '@/features/admin-groups/api/groupsApi';
import {surveysApi} from '@/features/admin-surveys/api/surveysApi';
import {libraryApi} from '@/features/admin-library/api/libraryApi';
import {learnersApi} from '@/features/admin-users/api/learnersApi';
import {authApi} from '@/features/auth/api/authApi';
import {catalogApi} from '@/features/admin-catalog/api/catalogApi';
import {learningPathsApi} from '@/features/admin-catalog/api/learningPathsApi';
import {resourcesApi} from '@/features/admin-catalog/api/resourcesApi';
import {
  UPLOAD_RULES,
  type MultipartUpload,
  type ScormPackage,
  type UploadKind,
  type VideoAsset,
} from '@/features/admin-catalog/model/types';
import {learnerApi} from '@/features/learner/api/learnerApi';
import {
  exeBytes,
  pngBytes,
  svgBytes,
  webpExtendedBytes,
} from '@/features/profile/model/imageBytes.fixtures';
import {supportApi} from '@/features/support/api/supportApi';
import {endpoints} from '@/lib/api/endpoints';
import {ApiError} from '@/lib/api/errors';
import {apiRequest} from '@/lib/api/request';
import {tokenStore} from '@/lib/auth/tokenStore';
import {ScormRuntime, type Scorm12Api} from '@/lib/scorm/runtime';
import {GROUP_A, GROUP_B, MOCK_PASSWORD} from './data/seed';
import {db, resetDb} from './db';
import {mockTiming} from './lib/assets';
import {handlers} from './handlers';
import {outbox} from './lib/emailLinks';
import {resetThrottles} from './lib/throttle';

const server = setupServer(...handlers);

beforeAll(() => server.listen({onUnhandledFrame: 'error'}));
afterEach(() => {
  tokenStore.clear();
  resetThrottles();
  resetDb();
  outbox.length = 0;
});
afterAll(() => server.close());

const signIn = (email: string, password = MOCK_PASSWORD) => authApi.login({email, password});

async function expectApiError(promise: Promise<unknown>, status: number, code: string) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({status, code});
  return error as ApiError;
}

function linkParams(link: string) {
  const url = new URL(link);
  return {uid: url.searchParams.get('uid') ?? '', token: url.searchParams.get('token') ?? ''};
}

describe('sign in (§2)', () => {
  it('signs in with the email (any case), stores both tokens, reads /me', async () => {
    await signIn('  GroupAdmin@Example.com ');
    expect(tokenStore.getAccess()).toBeTruthy();
    expect(tokenStore.getRefresh()).toBeTruthy();

    const me = await authApi.me();
    expect(me).toMatchObject({email: 'groupadmin@example.com', isStaff: false});
    expect(me.roles).toEqual(['group_admin', 'learner']);
    expect(me.adminGroups.map(group => group.name)).toEqual([GROUP_A, GROUP_B]);
  });

  it('rejects wrong passwords and pending accounts alike, then locks after 5 failures', async () => {
    await expectApiError(signIn('an.nguyen@example.com', 'wrong'), 400, 'invalid_grant');
    await expectApiError(signIn('dung.pham@example.com'), 400, 'invalid_grant');
    for (let attempt = 0; attempt < 4; attempt++) {
      await signIn('an.nguyen@example.com', 'wrong').catch(() => undefined);
    }
    await expectApiError(signIn('an.nguyen@example.com'), 429, 'account_locked');
  });

  it('refreshes once on 401 and retries the request transparently', async () => {
    await signIn('an.nguyen@example.com');
    const refresh = tokenStore.getRefresh() as string;
    tokenStore.setTokens({access: 'expired-access-token', refresh});

    const me = await authApi.me();
    expect(me.email).toBe('an.nguyen@example.com');
    expect(tokenStore.getRefresh()).not.toBe(refresh); // rotated
  });

  it('restores a session from the refresh token; a used refresh token is rejected', async () => {
    await signIn('an.nguyen@example.com');
    const first = tokenStore.getRefresh() as string;
    expect(await authApi.restoreSession()).toBe(true);

    tokenStore.setTokens({access: 'x', refresh: first});
    expect(await authApi.restoreSession()).toBe(false);
    expect(tokenStore.getRefresh()).toBeNull();
  });

  it('logout revokes the refresh token', async () => {
    await signIn('an.nguyen@example.com');
    const refresh = tokenStore.getRefresh() as string;
    await authApi.logout();
    expect(tokenStore.getAccess()).toBeNull();

    tokenStore.setTokens({access: 'x', refresh});
    expect(await authApi.restoreSession()).toBe(false);
  });
});

describe('passwords (§3–§5)', () => {
  it('reset: request → emailed link → validate → weak password → confirm → sign in', async () => {
    await authApi.requestPasswordReset('an.nguyen@example.com');
    const link = linkParams(outbox.at(-1)?.link ?? '');
    expect(link.uid).toBe('u-an');

    await authApi.validateResetLink(link);
    const weak = await expectApiError(
      authApi.confirmPasswordReset(link, '12345678'),
      400,
      'validation_error',
    );
    expect(weak.fields.new_password).toContain('quá phổ biến');

    await authApi.confirmPasswordReset(link, 'MatKhauMoi#2026');
    await expectApiError(authApi.validateResetLink(link), 400, 'invalid_reset_link'); // single use
    await signIn('an.nguyen@example.com', 'MatKhauMoi#2026');
  });

  it('reset request answers the same for unknown emails and validates the format', async () => {
    await authApi.requestPasswordReset('nobody@example.com');
    expect(outbox).toHaveLength(0);
    await expectApiError(authApi.requestPasswordReset('not-an-email'), 400, 'validation_error');
  });

  it('shares the 5 / 30 min password_reset throttle and sends Retry-After', async () => {
    const link = {uid: 'u-an', token: 'demo'};
    for (let call = 0; call < 5; call++) await authApi.validateResetLink(link);
    const error = await expectApiError(authApi.validateResetLink(link), 429, 'throttled');
    expect(error.retryAfter).toBeGreaterThan(0);
  });

  it('invitation: pending learner sets a first password, then signs in', async () => {
    const link = {uid: 'u-dung', token: 'demo'};
    await authApi.validateInvitation(link);
    await authApi.acceptInvitation(link, 'ChaoMung#2026');
    await signIn('dung.pham@example.com', 'ChaoMung#2026');
    await expectApiError(
      authApi.validateInvitation({uid: 'u-dung', token: 'expired'}),
      400,
      'invalid_invitation_link',
    );
  });

  it('change password: wrong current password → invalid_old_password', async () => {
    await signIn('an.nguyen@example.com');
    await expectApiError(
      authApi.changePassword({currentPassword: 'nope', newPassword: 'MatKhauMoi#2026'}),
      400,
      'invalid_old_password',
    );
    await authApi.changePassword({currentPassword: MOCK_PASSWORD, newPassword: 'MatKhauMoi#2026'});
  });
});

describe('learner (§7)', () => {
  it('lists assigned courses with own progress, course outline and learning paths', async () => {
    await signIn('an.nguyen@example.com');
    const courses = await learnerApi.listCourses();
    // 3 customer-experience courses + 6 training and leadership courses.
    expect(courses.count).toBe(9);
    expect(courses.results.find(c => c.id === 'c-cx-101')).toMatchObject({
      status: 'completed',
      percent: 100,
      estimated_minutes: 45,
    });

    const course = await learnerApi.getCourse('c-cx-complaints');
    expect(course.estimated_minutes).toBe(55);
    const statuses = course.modules.flatMap(m => m.lessons.map(l => l.status));
    expect(statuses).toEqual(['completed', 'completed', 'in_progress', 'not_started']);
    await expectApiError(learnerApi.getCourse('c-cx-journey'), 404, 'course_not_found');

    const paths = await learnerApi.listLearningPaths();
    expect(paths.results.map(p => p.id)).toEqual(['lp-cx', 'lp-training', 'lp-leadership']);
    // Only the assigned courses of a path, in the path's order.
    expect(paths.results[0]?.courses.map(c => c.id)).toEqual([
      'c-cx-101',
      'c-cx-standards',
      'c-cx-complaints',
    ]);
    expect(paths.results[1]?.courses[0]).toMatchObject({
      id: 'c-td-design',
      status: 'in_progress',
      percent: 50,
    });
  });

  it("a learner gets every lesson of their groups' courses", async () => {
    for (const email of [
      'an.nguyen@example.com',
      'anh.nguyen1@example.com',
      'binh.tran@example.com',
    ]) {
      await signIn(email);
      const {results} = await learnerApi.listCourses();
      const details = await Promise.all(results.map(c => learnerApi.getCourse(c.id)));
      const total = details.reduce(
        (sum, c) => sum + c.modules.reduce((n, m) => n + m.lessons.length, 0),
        0,
      );
      // Lớp A: 9 CX + 20 training/leadership lessons. binh.tran is also in Lớp B (10 more CX).
      expect(total).toBe(email.startsWith('binh') ? 39 : 29);
      tokenStore.clear();
    }
  });

  it('a learner blocked in their only group sees no course', async () => {
    await signIn('chi.le@example.com');
    expect((await learnerApi.listCourses()).count).toBe(0);
  });
});

describe('lesson content & progress (doc §7.4–7.7)', () => {
  it('serves a video lesson, keeps the furthest position and completes at 90%', async () => {
    await signIn('an.nguyen@example.com');
    const lesson = await learnerApi.getLesson('c-cx-complaints-m2-l1');
    expect(lesson).toMatchObject({
      kind: 'video',
      status: 'in_progress',
      scorm: null,
      survey: null,
      course: {id: 'c-cx-complaints'},
    });
    expect(lesson.module.id).toBeTruthy();
    expect(lesson.video).toMatchObject({
      ready: true,
      duration_seconds: 21,
      resume_position_seconds: 8,
    });
    expect(lesson.video?.playlist_url).toMatch(/\.m3u8$/);

    expect(await learnerApi.reportVideoProgress(lesson.id, {position_seconds: 13})).toEqual({
      status: 'in_progress',
      percent: 61,
      last_position_seconds: 13,
      max_position_seconds: 13,
    });
    // Going back moves the resume point, not the furthest point.
    expect(await learnerApi.reportVideoProgress(lesson.id, {position_seconds: 5})).toMatchObject({
      percent: 61,
      last_position_seconds: 5,
      max_position_seconds: 13,
    });
    const done = await learnerApi.reportVideoProgress(lesson.id, {position_seconds: 19});
    expect(done).toMatchObject({status: 'completed', percent: 100});
    expect((await learnerApi.getCourse('c-cx-complaints')).percent).toBe(75);

    await expectApiError(
      learnerApi.reportVideoProgress(lesson.id, {position_seconds: -1}),
      400,
      'validation_error',
    );
    await expectApiError(
      learnerApi.reportVideoProgress('c-cx-complaints-m1-l2', {position_seconds: 1}),
      400,
      'lesson_not_video',
    );
    await expectApiError(learnerApi.getLesson('c-cx-journey-m1-l1'), 404, 'lesson_not_found');
  });

  it('shows a video that is still encoding as not ready', async () => {
    await signIn('binh.tran@example.com');
    const lesson = await learnerApi.getLesson('c-cx-measure-m1-l3');
    expect(lesson.video).toMatchObject({ready: false, duration_seconds: null});
    await expectApiError(
      learnerApi.reportVideoProgress(lesson.id, {position_seconds: 1}),
      409,
      'video_not_ready',
    );
  });

  it('launches SCORM, runs the 1.2 API on the SPA side and records the result', async () => {
    await signIn('groupadmin@example.com');
    const lessonId = 'c-cx-101-m1-l3';
    expect(await learnerApi.getLesson(lessonId)).toMatchObject({
      kind: 'scorm',
      status: 'not_started',
      scorm: {ready: true, version: '1.2', mode: 'normal'},
    });
    await expectApiError(
      learnerApi.commitScorm(lessonId, {'cmi.core.lesson_status': 'incomplete'}),
      409,
      'scorm_not_playable',
    );

    const launch = await learnerApi.launchScorm(lessonId);
    expect(launch).toMatchObject({version: '1.2', mode: 'normal'});
    expect(launch.launch_url).toBeTruthy();
    expect(launch.cmi).toMatchObject({
      'cmi.core.entry': 'ab-initio',
      'cmi.core.student_name': 'Trần Văn Quản Lý',
    });
    expect((await learnerApi.getLesson(lessonId)).status).toBe('in_progress');

    const runtime = new ScormRuntime({
      version: '1.2',
      initialValues: launch.cmi,
      send: (payload, {keepalive}) =>
        learnerApi.commitScorm(lessonId, payload.cmi, {isFinal: payload.is_final, keepalive}),
    });
    const api = runtime.createApi() as Scorm12Api;
    api.LMSInitialize('');
    api.LMSSetValue('cmi.core.lesson_location', '4');
    api.LMSSetValue('cmi.core.lesson_status', 'passed');
    api.LMSSetValue('cmi.core.session_time', '0000:01:30');
    api.LMSFinish('');
    await new Promise(resolve => setTimeout(resolve, 20));

    expect((await learnerApi.getLesson(lessonId)).status).toBe('completed');
    expect((await learnerApi.getCourse('c-cx-101')).percent).toBe(67);

    // Completed lessons open in review mode; nothing is saved any more.
    const review = await learnerApi.launchScorm(lessonId);
    expect(review.mode).toBe('review');
    expect((await learnerApi.getLesson(lessonId)).scorm?.mode).toBe('review');
    expect(review.cmi).toMatchObject({'cmi.core.total_time': '0000:01:30.00'});
    expect(review.cmi['cmi.core.lesson_location']).toBe('4');
    await learnerApi.commitScorm(lessonId, {'cmi.core.lesson_location': '9'});
    expect((await learnerApi.launchScorm(lessonId)).cmi['cmi.core.lesson_location']).toBe('4');
  });
});

describe('surveys (doc §7.8) & certificates (mock only)', () => {
  const surveyLesson = 'c-cx-complaints-m2-l2';

  it('submits a survey once, checks each question, mails a copy and completes the lesson', async () => {
    await signIn('an.nguyen@example.com');
    const lesson = await learnerApi.getLesson(surveyLesson);
    expect(lesson.kind).toBe('survey');
    expect(lesson.survey?.questions.map(q => q.kind)).toEqual(['single', 'multi', 'text']);
    expect(lesson.survey).toMatchObject({submitted_at: null, answers: null});

    const invalid = await expectApiError(
      learnerApi.submitSurvey(surveyLesson, []),
      400,
      'invalid_answers',
    );
    expect(Object.keys(invalid.fields)).toEqual(['cpl-rating', 'cpl-story']);

    const body = [
      {question_id: 'cpl-rating', choice_ids: ['cpl-rating-2']},
      {question_id: 'cpl-apply', choice_ids: ['cpl-apply-1']},
      {question_id: 'cpl-story', text: 'Nghe hết rồi mới giải thích.'},
    ];
    // The response lists every answer in the full shape (empty text / choice_ids).
    const answers = [
      {question_id: 'cpl-rating', text: '', choice_ids: ['cpl-rating-2']},
      {question_id: 'cpl-apply', text: '', choice_ids: ['cpl-apply-1']},
      {question_id: 'cpl-story', text: 'Nghe hết rồi mới giải thích.', choice_ids: []},
    ];
    const result = await learnerApi.submitSurvey(surveyLesson, body);
    expect(result).toMatchObject({answers});
    expect(result.submitted_at).toBeTruthy();
    expect((await learnerApi.getLesson(surveyLesson)).status).toBe('completed');
    expect(outbox.at(-1)).toMatchObject({
      to: 'an.nguyen@example.com',
      subject: 'Câu trả lời khảo sát: Đánh giá cuối khoá',
    });
    expect(outbox.at(-1)?.body).toContain('Hữu ích');
    expect((await learnerApi.getLesson(surveyLesson)).survey).toMatchObject({
      submitted_at: result.submitted_at,
      answers,
    });
    await expectApiError(
      learnerApi.submitSurvey(surveyLesson, body),
      409,
      'survey_already_submitted',
    );
  });

  it('issues a certificate when the last lesson completes, lists it and links the PDF', async () => {
    await signIn('an.nguyen@example.com');
    expect((await learnerApi.getCourse('c-cx-complaints')).certificate).toBeNull();
    await learnerApi.reportVideoProgress('c-cx-complaints-m2-l1', {position_seconds: 21});
    await learnerApi.submitSurvey(surveyLesson, [
      {question_id: 'cpl-rating', choice_ids: ['cpl-rating-1']},
      {question_id: 'cpl-story', text: 'Ổn.'},
    ]);

    const course = await learnerApi.getCourse('c-cx-complaints');
    expect(course).toMatchObject({status: 'completed', percent: 100});
    expect(course.certificate).not.toBeNull();
    const list = await learnerApi.listCertificates();
    expect(list.results.map(c => c.course_id)).toEqual(['c-cx-complaints', 'c-cx-101']);

    const link = await learnerApi.getCertificateDownload(course.certificate?.id ?? '');
    expect(link.url).toMatch(/^blob:/);
    await expectApiError(
      learnerApi.getCertificateDownload('cert-binh-101'),
      404,
      'certificate_not_found',
    );
  });
});

describe('dashboard & reports (phase 3, proposed)', () => {
  const surveyLesson = 'c-cx-complaints-m2-l2';

  it('sums every administered group, or one group; learners and members get 403', async () => {
    await signIn('groupadmin@example.com');
    const all = await reportsApi.getDashboard();
    expect(all.groups.map(g => g.name)).toEqual([GROUP_B, GROUP_A]); // sorted by name
    // One row per group and course: 9 + 9.
    expect(all.courses).toHaveLength(18);
    const {progress} = all;
    expect(progress.not_started + progress.in_progress + progress.completed).toBe(progress.total);
    expect(progress.total).toBe(all.courses.reduce((sum, row) => sum + row.progress.total, 0));

    const lopA = await reportsApi.getDashboard({group: 'g-lop-a'});
    expect(lopA.groups.map(g => g.id)).toEqual(['g-lop-a']);
    // 25 members (the admin is not one), chi.le + 2 generated learners blocked.
    expect(lopA.learners.active + lopA.learners.pending + lopA.learners.blocked).toBe(25);
    expect(lopA.learners.blocked).toBe(3);
    expect(lopA.courses.every(row => row.progress.total === 22)).toBe(true);
    expect(lopA.surveys.map(row => row.lesson.id)).toContain(surveyLesson);

    await signIn('an.nguyen@example.com');
    await expectApiError(reportsApi.getDashboard(), 403, 'permission_denied');
    await expectApiError(reportsApi.getDashboard({group: 'g-lop-a'}), 403, 'permission_denied');
  });

  it('counts a survey answer and a finished course as soon as they happen', async () => {
    await signIn('groupadmin@example.com');
    const before = await reportsApi.getDashboard({group: 'g-lop-a'});
    const row = (d: typeof before) => d.courses.find(c => c.course.id === 'c-cx-complaints');

    await signIn('an.nguyen@example.com');
    await learnerApi.reportVideoProgress('c-cx-complaints-m2-l1', {position_seconds: 21});
    await learnerApi.submitSurvey(surveyLesson, [
      {question_id: 'cpl-rating', choice_ids: ['cpl-rating-1']},
      {question_id: 'cpl-story', text: 'Ổn.'},
    ]);

    await signIn('groupadmin@example.com');
    const after = await reportsApi.getDashboard({group: 'g-lop-a'});
    expect(row(after)?.progress.completed).toBe((row(before)?.progress.completed ?? 0) + 1);
    expect(after.certificates).toBe(before.certificates + 1);
    expect(after.survey_responses).toBe(before.survey_responses + 1);
  });

  it('reports a course per lesson and lists its learners by status', async () => {
    await signIn('groupadmin@example.com');
    const report = await reportsApi.getCourseReport('g-lop-a', 'c-cx-complaints');
    expect(report.lessons.map(l => l.kind)).toEqual(['video', 'scorm', 'video', 'survey']);
    const survey = report.lessons.at(-1);
    expect(survey?.responses).toBe(survey?.completed);
    expect(report.lessons[0]?.responses).toBeNull();
    expect(report.certificates).toBe(report.progress.completed);

    const done = await reportsApi.listCourseLearners('g-lop-a', 'c-cx-complaints', {
      status: 'completed',
    });
    expect(done.count).toBe(report.progress.completed);
    expect(done.results.every(r => r.certificate && r.completed_lessons === 4)).toBe(true);
    const found = await reportsApi.listCourseLearners('g-lop-a', 'c-cx-complaints', {
      search: 'BINH',
    });
    expect(found.results.map(r => r.learner.email)).toEqual(['binh.tran@example.com']);
    expect(found.results[0]).toMatchObject({status: 'completed', percent: 100});

    await expectApiError(
      reportsApi.getCourseReport('g-lop-a', 'c-cx-journey'),
      404,
      'group_course_not_found',
    );
  });

  it("shows one learner's courses by learning path", async () => {
    await signIn('groupadmin@example.com');
    const binh = await reportsApi.getLearnerProgress('g-lop-a', 'u-binh');
    expect(binh.learner.email).toBe('binh.tran@example.com');
    expect(binh.learning_paths.map(p => p.courses.map(c => c.id))).toEqual([
      ['c-cx-101', 'c-cx-standards', 'c-cx-complaints'],
      ['c-td-design', 'c-td-elearning', 'c-td-classroom'],
      ['c-ld-foundation', 'c-ld-middle', 'c-ld-communication'],
    ]);
    // Every seed course is in a path.
    expect(binh.other_courses).toEqual([]);
    expect(binh.summary).toMatchObject({total: 9, completed: 2, in_progress: 3, certificates: 2});
    await expectApiError(
      reportsApi.getLearnerProgress('g-lop-b', 'u-an'),
      404,
      'learner_not_found',
    );
  });

  it('lists the group surveys, sums a survey and pages the text answers (doc §8.6)', async () => {
    await signIn('groupadmin@example.com');
    const list = await surveysApi.list('g-lop-a');
    expect(list.results.map(item => item.lesson.id)).toContain(surveyLesson);
    const item = list.results.find(row => row.lesson.id === surveyLesson);
    expect(item).toMatchObject({course: {id: 'c-cx-complaints'}});
    expect(item?.respondents).toBeGreaterThan(0);
    expect(item?.members).toBeGreaterThanOrEqual(item?.respondents ?? 0);

    const summary = await surveysApi.get('g-lop-a', item?.id ?? '');
    expect(summary.respondents).toBe(item?.respondents);
    const [rating, apply, story] = summary.questions;
    expect(rating?.choices.reduce((sum, choice) => sum + choice.count, 0)).toBe(
      summary.respondents,
    );
    expect(apply?.kind).toBe('multi');
    expect(story).toMatchObject({kind: 'text', choices: []});

    const answers = await surveysApi.listTextAnswers('g-lop-a', summary.id, story?.id ?? '');
    expect(answers.count).toBe(story?.answered);
    expect(answers.results[0]).toMatchObject({
      learner: {full_name: expect.any(String), email: expect.any(String)},
      text: expect.any(String),
    });
    const times = answers.results.map(answer => answer.submitted_at);
    expect(times).toEqual([...times].sort().reverse());

    await expectApiError(
      surveysApi.listTextAnswers('g-lop-a', summary.id, rating?.id ?? ''),
      400,
      'question_not_text',
    );
    await expectApiError(surveysApi.get('g-lop-a', 'c-cx-101-m1-l1'), 404, 'survey_not_found');
  });
});

/** A zip holding the given files, stored or deflated (what a SCORM package is). */
async function zipOf(files: Record<string, string>, {isDeflated = false} = {}): Promise<Blob> {
  const encoder = new TextEncoder();
  const records: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(text);
    const data = isDeflated
      ? new Uint8Array(
          await new Response(
            new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')),
          ).arrayBuffer(),
        )
      : raw;
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, isDeflated ? 8 : 0, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    const entry = new Uint8Array(46 + nameBytes.length);
    const ev = new DataView(entry.buffer);
    ev.setUint32(0, 0x02014b50, true);
    ev.setUint16(10, isDeflated ? 8 : 0, true);
    ev.setUint32(20, data.length, true);
    ev.setUint32(24, raw.length, true);
    ev.setUint16(28, nameBytes.length, true);
    ev.setUint32(42, offset, true);
    entry.set(nameBytes, 46);
    records.push(local, data);
    directory.push(entry);
    offset += local.length + data.length;
  }
  const count = directory.length;
  const size = directory.reduce((sum, entry) => sum + entry.length, 0);
  const end = new Uint8Array(22);
  const dv = new DataView(end.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(8, count, true);
  dv.setUint16(10, count, true);
  dv.setUint32(12, size, true);
  dv.setUint32(16, offset, true);
  return new Blob([...records, ...directory, end].map(part => part.slice()));
}

const manifest = (version: string, scos = 1) =>
  `<manifest><metadata><schemaversion>${version}</schemaversion></metadata><resources>${'<resource adlcp:scormtype="sco" href="index.html"/>'.repeat(scos)}</resources></manifest>`;

/**
 * The browser's multipart upload, by hand (Node has no XHR): start, PUT each part to its
 * presigned URL keeping the ETag, complete.
 */
async function uploadByHand(
  kind: UploadKind,
  file: Blob,
  filename: string,
  {skipLast = false} = {},
) {
  const start = await apiRequest<{
    video?: VideoAsset;
    scorm_package?: ScormPackage;
    upload: MultipartUpload;
  }>(kind === 'video' ? endpoints.videos : endpoints.scormPackages, {
    method: 'POST',
    body: {filename, content_type: UPLOAD_RULES[kind].contentType, size: file.size},
  });
  const id = (start.video ?? start.scorm_package)?.id ?? '';
  const parts: {part_number: number; etag: string}[] = [];
  const sent = skipLast ? start.upload.parts.slice(0, -1) : start.upload.parts;
  for (const part of sent) {
    const from = (part.part_number - 1) * start.upload.part_size;
    const response = await fetch(part.url, {
      method: 'PUT',
      body: file.slice(from, from + start.upload.part_size),
    });
    parts.push({part_number: part.part_number, etag: response.headers.get('ETag') ?? ''});
  }
  const complete =
    kind === 'video' ? endpoints.videoComplete(id) : endpoints.scormPackageComplete(id);
  return {
    id,
    complete: () =>
      apiRequest<VideoAsset & ScormPackage>(complete, {method: 'POST', body: {parts}}),
  };
}

describe('catalog: courses, lessons, uploads, learning paths (proposed)', () => {
  const timing = {...mockTiming};
  beforeAll(() => Object.assign(mockTiming, {videoProcessingMs: 0, scormValidationMs: 0}));
  afterAll(() => Object.assign(mockTiming, timing));

  it('scopes courses: course admins see theirs (drafts too), master admins all', async () => {
    await signIn('trang.dang@example.com');
    const mine = await catalogApi.listCourses();
    expect(mine.results.map(course => [course.id, course.status])).toEqual([
      ['c-cx-welcome', 'draft'],
      ['c-cx-101', 'published'],
      ['c-cx-complaints', 'published'],
    ]);
    expect((await catalogApi.listCourses({status: 'draft'})).count).toBe(1);
    const complaints = await catalogApi.getCourse('c-cx-complaints');
    expect(complaints).toMatchObject({group_count: 1, module_count: 2, lesson_count: 4});
    expect(complaints.admins.map(admin => admin.full_name)).toEqual(['Đặng Thu Trang']);
    await expectApiError(catalogApi.getCourse('c-cx-journey'), 404, 'course_not_found');

    await signIn('master@example.com');
    expect((await catalogApi.listCourses()).count).toBe(16);
    await signIn('groupadmin@example.com');
    await expectApiError(catalogApi.listCourses(), 403, 'permission_denied');
  });

  it('gives a course to groups (master admins only); a group that loses it loses its settings', async () => {
    await signIn('master@example.com');
    expect((await catalogApi.listGroups()).results.map(group => group.id)).toEqual([
      'g-lop-b',
      'g-lop-a',
    ]);
    const given = await catalogApi.setCourseGroups('c-cx-welcome', ['g-lop-a', 'g-lop-b']);
    expect(given.groups.map(group => group.id)).toEqual(['g-lop-b', 'g-lop-a']);
    expect(given.group_count).toBe(2);

    // A group's settings survive the course staying in that group.
    makeCourseAdmin('g-lop-a', 'u-groupadmin');
    await signIn('groupadmin@example.com');
    await groupsApi.saveCourseSettings('g-lop-a', 'c-cx-welcome', {
      learning_mode: 'sequential',
      optional_lesson_ids: [],
    });
    await signIn('master@example.com');
    await catalogApi.setCourseGroups('c-cx-welcome', ['g-lop-a']);
    await signIn('groupadmin@example.com');
    expect((await groupsApi.getCourseSettings('g-lop-a', 'c-cx-welcome')).learning_mode).toBe(
      'sequential',
    );

    await signIn('master@example.com');
    await catalogApi.setCourseGroups('c-cx-welcome', []);
    expect((await catalogApi.getCourse('c-cx-welcome')).group_count).toBe(0);
    await expectApiError(
      catalogApi.setCourseGroups('c-cx-welcome', ['g-none']),
      400,
      'validation_error',
    );
    // Course admins write content but do not give courses to groups.
    await signIn('trang.dang@example.com');
    await expectApiError(catalogApi.listGroups(), 403, 'permission_denied');
    await expectApiError(
      catalogApi.setCourseGroups('c-cx-101', ['g-lop-a']),
      403,
      'permission_denied',
    );
  });
  it('builds a course: modules, lessons, survey, order, publish rules', async () => {
    await signIn('master@example.com');
    const course = await catalogApi.createCourse({
      title: '  Giữ chân khách hàng ',
      description: '',
    });
    expect(course).toMatchObject({title: 'Giữ chân khách hàng', status: 'draft', modules: []});
    expect(course.groups).toEqual([]);
    await expectApiError(catalogApi.publish(course.id), 409, 'course_not_ready');

    const first = await catalogApi.addModule(course.id, 'Chương 1');
    const second = await catalogApi.addModule(course.id, 'Chương 2');
    const survey = await catalogApi.addLesson(first.id, {
      title: 'Khảo sát đầu vào',
      kind: 'survey',
    });
    expect(survey.survey).toEqual({description: '', questions: [], response_count: 0});
    const notReady = await expectApiError(catalogApi.publish(course.id), 409, 'course_not_ready');
    expect(notReady.fields[survey.id]).toBe('Khảo sát chưa có câu hỏi.');

    const invalid = catalogApi.updateLesson(survey.id, {
      survey: {
        description: '',
        questions: [
          {
            id: null,
            kind: 'single',
            prompt: 'Bạn biết gì?',
            is_required: true,
            options: [{id: null, label: 'A'}],
            max_length: null,
          },
        ],
      },
    });
    await expectApiError(invalid, 400, 'validation_error');
    const written = await catalogApi.updateLesson(survey.id, {
      survey: {
        description: 'Trước khi học',
        questions: [
          {
            id: null,
            kind: 'single',
            prompt: 'Bạn đã từng giữ chân khách?',
            is_required: true,
            options: [
              {id: null, label: 'Có'},
              {id: null, label: 'Chưa'},
            ],
            max_length: null,
          },
          {
            id: null,
            kind: 'text',
            prompt: 'Bạn muốn học gì?',
            is_required: false,
            options: [],
            max_length: 300,
          },
        ],
      },
    });
    const [question] = written.survey?.questions ?? [];
    expect(question?.id).toBeTruthy();
    expect(question?.options.every(option => option.id)).toBe(true);

    // The whole order must match: a stale one is refused, a full one applied.
    const stale = catalogApi.setStructure(course.id, {modules: [{id: first.id, lesson_ids: []}]});
    await expectApiError(stale, 409, 'structure_outdated');
    const moved = await catalogApi.setStructure(course.id, {
      modules: [
        {id: second.id, lesson_ids: [survey.id]},
        {id: first.id, lesson_ids: []},
      ],
    });
    expect(
      moved.modules.map(module => [module.title, module.order, module.lessons.length]),
    ).toEqual([
      ['Chương 2', 1, 1],
      ['Chương 1', 2, 0],
    ]);

    const published = await catalogApi.publish(course.id);
    expect(published.status).toBe('published');
    await catalogApi.deleteModule(second.id);
    expect((await catalogApi.getCourse(course.id)).lesson_count).toBe(0);
    await catalogApi.deleteCourse(course.id);
    await expectApiError(catalogApi.getCourse(course.id), 404, 'course_not_found');
    await expectApiError(catalogApi.deleteCourse('c-cx-101'), 409, 'course_assigned');
  });

  it('uploads a video in parts, encodes it, attaches it to a lesson', async () => {
    await signIn('master@example.com');
    const mp4 = new Blob([new Uint8Array(9 * 1024 * 1024)]);
    await expectApiError(
      apiRequest(endpoints.videos, {
        method: 'POST',
        body: {filename: 'a.mov', content_type: 'video/quicktime', size: 10},
      }),
      400,
      'file_type_not_allowed',
    );
    const partial = await uploadByHand('video', mp4, 'chao-hoi.mp4', {skipLast: true});
    await expectApiError(partial.complete(), 400, 'upload_incomplete');

    const upload = await uploadByHand('video', mp4, 'chao-hoi.mp4');
    const video = await upload.complete();
    expect(video).toMatchObject({
      state: 'ready',
      size_bytes: mp4.size,
      original_name: 'chao-hoi.mp4',
    });

    const welcome = await catalogApi.getCourse('c-cx-welcome');
    const failed = welcome.modules[0]?.lessons[1];
    expect(failed?.video?.state).toBe('failed');
    const replaced = await catalogApi.updateLesson(failed?.id ?? '', {video_id: video.id});
    expect(replaced.video?.id).toBe(video.id);
    // The failed upload can still be encoded again (it stays in the library).
    const retried = await catalogApi.retryVideo('v-c-cx-welcome-m1-l2');
    expect(retried.state).toBe('ready');
    await expectApiError(catalogApi.retryVideo(retried.id), 409, 'video_not_failed');
    await expectApiError(
      Promise.resolve(retried).then(() => catalogApi.retryVideo(retried.id)),
      409,
      'video_not_failed',
    );
    await expectApiError(
      catalogApi.updateLesson(failed?.id ?? '', {scorm_package_id: 's-c-cx-welcome-m1-l3'}),
      400,
      'validation_error',
    );
  });

  it('validates SCORM packages: manifest at the root, one SCO, 1.2 or 2004', async () => {
    await signIn('master@example.com');
    const check = async (file: Blob) =>
      await (await uploadByHand('scorm', file, 'goi.zip')).complete();

    expect(await check(new Blob(['không phải zip']))).toMatchObject({
      state: 'invalid',
      error: 'Tệp không phải gói zip hợp lệ.',
    });
    expect(await check(await zipOf({'index.html': '<html/>'}))).toMatchObject({state: 'invalid'});
    expect(await check(await zipOf({'imsmanifest.xml': manifest('1.2', 2)}))).toMatchObject({
      error: 'Gói có nhiều SCO. Hệ thống chỉ hỗ trợ gói một SCO.',
    });
    expect(await check(await zipOf({'imsmanifest.xml': manifest('1.2')}))).toMatchObject({
      state: 'ready',
      version: '1.2',
    });
    const deflated = await zipOf(
      {'imsmanifest.xml': manifest('2004 4th Edition')},
      {isDeflated: true},
    );
    const pkg = await check(deflated);
    expect(pkg).toMatchObject({state: 'ready', version: '2004', error: null});

    const welcome = await catalogApi.getCourse('c-cx-welcome');
    const lesson = await catalogApi.addLesson(welcome.modules[0]?.id ?? '', {
      title: 'Gói mới',
      kind: 'scorm',
      scorm_package_id: pkg.id,
    });
    expect(lesson.scorm_package).toMatchObject({id: pkg.id, version: '2004'});
  });

  it('hides drafts from learners; answered surveys keep their questions', async () => {
    await signIn('master@example.com');
    await catalogApi.unpublish('c-cx-101');
    await signIn('an.nguyen@example.com');
    expect((await learnerApi.listCourses()).results.map(course => course.id)).not.toContain(
      'c-cx-101',
    );
    await expectApiError(learnerApi.getCourse('c-cx-101'), 404, 'course_not_found');
    await signIn('master@example.com');
    await catalogApi.publish('c-cx-101');
    await signIn('an.nguyen@example.com');
    expect((await learnerApi.listCourses()).results.map(course => course.id)).toContain('c-cx-101');

    await signIn('master@example.com');
    const course = await catalogApi.getCourse('c-cx-complaints');
    const survey = course.modules[1]?.lessons[1];
    const questions = survey?.survey?.questions ?? [];
    expect(survey?.survey?.response_count).toBeGreaterThan(0);
    const asInput = questions.map(question => ({
      ...question,
      options: question.options.map(option => ({...option})),
    }));
    await expectApiError(
      catalogApi.updateLesson(survey?.id ?? '', {
        survey: {description: '', questions: asInput.slice(1)},
      }),
      409,
      'survey_has_responses',
    );
    const reworded = await catalogApi.updateLesson(survey?.id ?? '', {
      survey: {
        description: 'Cảm ơn bạn.',
        questions: asInput.map((question, index) =>
          index === 0 ? {...question, prompt: 'Câu hỏi mới?'} : question,
        ),
      },
    });
    expect(reworded.survey?.questions[0]?.prompt).toBe('Câu hỏi mới?');
  });

  it("learning paths: each group's own, read by both admins, written by the course admin", async () => {
    makeCourseAdmin('g-lop-a', 'u-an');
    await signIn('groupadmin@example.com');
    expect((await learningPathsApi.list('g-lop-a')).results.map(p => p.id)).toEqual([
      'lp-cx',
      'lp-training',
      'lp-leadership',
    ]);
    expect((await learningPathsApi.list('g-lop-b')).results.map(p => p.id)).toEqual([
      'lp-cx-b',
      'lp-training-b',
      'lp-leadership-b',
    ]);
    // Another group's path is not found through this group.
    await expectApiError(
      learningPathsApi.get('g-lop-a', 'lp-cx-b'),
      404,
      'learning_path_not_found',
    );

    // The group admin only reads: the course admin (Nguyễn Văn An) writes.
    await signIn('an.nguyen@example.com');
    const path = await learningPathsApi.create('g-lop-a', {title: 'Lộ trình mới', description: ''});
    expect(path.courses).toEqual([]);
    const renamed = await learningPathsApi.update('g-lop-a', path.id, {
      title: 'Lộ trình tân binh',
      description: 'Mô tả mới',
    });
    expect(renamed).toMatchObject({title: 'Lộ trình tân binh', description: 'Mô tả mới'});

    // Only courses given to Lớp A; the order is the one sent.
    await expectApiError(
      learningPathsApi.setCourses('g-lop-a', path.id, ['c-cx-101', 'c-cx-voc']),
      400,
      'course_not_in_group',
    );
    const filled = await learningPathsApi.setCourses('g-lop-a', path.id, [
      'c-cx-standards',
      'c-cx-101',
      'c-cx-complaints',
    ]);
    expect(filled.courses.map(course => course.id)).toEqual([
      'c-cx-standards',
      'c-cx-101',
      'c-cx-complaints',
    ]);

    // The course admin of the group manages paths; a plain member does not.
    expect((await learningPathsApi.get('g-lop-a', path.id)).title).toBe('Lộ trình tân binh');
    // Lớp A's learners see it on their dashboard.
    expect((await learnerApi.listLearningPaths()).results.map(p => p.id)).toContain(path.id);
    await signIn('binh.tran@example.com');
    await expectApiError(learningPathsApi.list('g-lop-a'), 403, 'permission_denied');
    // Master admins and course admins do not manage learning paths.
    await signIn('master@example.com');
    await expectApiError(learningPathsApi.list('g-lop-a'), 404, 'group_not_found');

    // The group admin reads the paths but does not write them (403).
    await signIn('groupadmin@example.com');
    expect((await learningPathsApi.list('g-lop-a')).count).toBeGreaterThan(0);
    await expectApiError(
      learningPathsApi.create('g-lop-a', {title: 'Không được', description: ''}),
      403,
      'permission_denied',
    );
    await signIn('an.nguyen@example.com');
    await learningPathsApi.remove('g-lop-a', path.id);
    await expectApiError(learningPathsApi.get('g-lop-a', path.id), 404, 'learning_path_not_found');
  });
  it('resource library: shared uploads, filters, usage, reuse, preview, delete rules', async () => {
    await signIn('master@example.com');
    const all = await resourcesApi.list({pageSize: 100});
    // One library for the catalog, newest first.
    expect(all.results[0]).toMatchObject({
      id: 'v-lib-ceo-message',
      kind: 'video',
      state: 'ready',
      duration_seconds: 21,
      uploaded_by: {id: 'u-master', full_name: 'Vũ Thanh Tùng'},
      usages: [],
      can_delete: true,
    });
    expect(all.results.some(resource => resource.uploaded_by.id === 'u-huy')).toBe(true);
    const dates = all.results.map(resource => resource.created_at);
    expect([...dates].sort().reverse()).toEqual(dates);
    const journeyVideo = all.results.find(resource => resource.id === 'v-c-cx-journey-m1-l1');
    expect(journeyVideo?.usages).toEqual([
      {
        course: {id: 'c-cx-journey', title: 'Bản đồ hành trình khách hàng', status: 'published'},
        lesson: {id: 'c-cx-journey-m1-l1', title: 'Điểm chạm và khoảnh khắc sự thật'},
        can_manage: true,
      },
    ]);

    const broken = await resourcesApi.list({status: 'error', usage: 'unused'});
    expect(broken.results.map(resource => resource.id)).toEqual([
      'v-lib-roleplay-raw',
      's-lib-full-course',
    ]);
    const encoding = await resourcesApi.list({status: 'processing'});
    expect(encoding.results.map(resource => resource.id)).toEqual(['v-c-cx-measure-m1-l3']);
    const heard = await resourcesApi.list({search: 'HEARD', kind: 'video'});
    expect(heard.results.map(resource => resource.id)).toEqual([
      'v-c-cx-complaints-m1-l1',
      'v-lib-heard-old',
    ]);
    await expectApiError(resourcesApi.list({kind: 'pdf' as UploadKind}), 400, 'validation_error');

    // Reuse: a ready video from the library in another lesson.
    const welcome = await catalogApi.getCourse('c-cx-welcome');
    const reused = await catalogApi.addLesson(welcome.modules[0]?.id ?? '', {
      title: 'Thông điệp từ tổng giám đốc',
      kind: 'video',
      video_id: 'v-lib-ceo-message',
    });
    expect(reused.video).toMatchObject({id: 'v-lib-ceo-message', state: 'ready'});
    const unused = await resourcesApi.list({usage: 'unused', kind: 'video'});
    expect(unused.results.map(resource => resource.id)).not.toContain('v-lib-ceo-message');

    expect(await resourcesApi.videoPreview('v-lib-ceo-message')).toMatchObject({
      playlist_url: expect.stringContaining('.m3u8'),
    });
    await expectApiError(resourcesApi.videoPreview('v-lib-roleplay-raw'), 409, 'video_not_ready');

    // Delete: only once no lesson uses the file.
    const remove = (kind: UploadKind, id: string) => resourcesApi.remove({kind, id});
    await expectApiError(remove('video', 'v-c-cx-101-m1-l1'), 409, 'resource_in_use');
    await remove('video', 'v-lib-heard-old');
    await remove('scorm', 's-lib-full-course');
    await expectApiError(remove('scorm', 's-lib-full-course'), 404, 'scorm_package_not_found');
    await expectApiError(remove('video', 'v-lib-ceo-message'), 409, 'resource_in_use');
    await catalogApi.deleteLesson(reused.id);
    await remove('video', 'v-lib-ceo-message');

    // An upload still in progress is not in the library yet.
    const started = await apiRequest<{video: VideoAsset}>(endpoints.videos, {
      method: 'POST',
      body: {filename: 'moi.mp4', content_type: 'video/mp4', size: 1024},
    });
    const listed = await resourcesApi.list({pageSize: 100});
    expect(listed.results.map(resource => resource.id)).not.toContain(started.video.id);

    // The course content library is for catalog managers; a group's library is its own API.
    await signIn('groupadmin@example.com');
    await expectApiError(resourcesApi.list(), 403, 'permission_denied');
    await expectApiError(remove('video', 'v-lib-heard-old'), 403, 'permission_denied');
  });
});

/** The super admin names a group's course admin (Django Admin on the real backend). */
function makeCourseAdmin(groupId: string, userId: string) {
  const group = db.groups.find(candidate => candidate.id === groupId);
  if (group) group.course_admin_id = userId;
}

describe('course admin, course settings and group rules', () => {
  it('lets the course admin manage courses while both admins read everything', async () => {
    makeCourseAdmin('g-lop-a', 'u-an');

    await signIn('an.nguyen@example.com');
    const me = await authApi.me();
    expect(me.courseAdminGroups.map(group => group.id)).toEqual(['g-lop-a']);
    expect(me.roles).toContain('course_admin');
    const group = await groupsApi.getGroup('g-lop-a');
    expect(group).toMatchObject({is_admin: false, is_course_admin: true});
    expect((await groupsApi.listGroupCourses('g-lop-a')).count).toBeGreaterThan(0);
    expect((await groupsApi.getCourseSettings('g-lop-a', 'c-cx-101')).allow_seek).toBe(true);
    expect((await reportsApi.getCourseReport('g-lop-a', 'c-cx-101')).course.id).toBe('c-cx-101');
    // Sees everything: certificates and the learners list; changes no people.
    expect((await learnersApi.list({group: 'g-lop-a'})).count).toBeGreaterThan(0);
    await groupsApi.listCertificates('g-lop-a');
    await expectApiError(
      learnersApi.add({group: 'g-lop-a', email: 'moi@example.com', full_name: 'Người Mới'}),
      403,
      'permission_denied',
    );

    // Course rules, with allow_seek.
    const saved = await groupsApi.saveCourseSettings('g-lop-a', 'c-cx-101', {
      learning_mode: 'free',
      optional_lesson_ids: [],
      allow_seek: false,
    });
    expect(saved.allow_seek).toBe(false);

    // The group admin reads the settings but cannot save them; the row shows the course admin.
    await signIn('groupadmin@example.com');
    expect((await groupsApi.getGroup('g-lop-a')).is_course_admin).toBe(false);
    expect((await groupsApi.getCourseSettings('g-lop-a', 'c-cx-101')).allow_seek).toBe(false);
    await expectApiError(
      groupsApi.saveCourseSettings('g-lop-a', 'c-cx-101', {
        learning_mode: 'free',
        optional_lesson_ids: [],
      }),
      403,
      'permission_denied',
    );
    const rows = await learnersApi.list({group: 'g-lop-a'});
    expect(rows.results.find(row => row.id === 'u-an')?.is_course_admin).toBe(true);
  });

  it('validates and saves settings; a sequential group locks later required lessons', async () => {
    makeCourseAdmin('g-lop-a', 'u-groupadmin');
    await signIn('groupadmin@example.com');
    const settings = await groupsApi.getCourseSettings('g-lop-a', 'c-cx-complaints');
    const lessonIds = settings.modules.flatMap(module => module.lessons.map(lesson => lesson.id));
    await expectApiError(
      groupsApi.saveCourseSettings('g-lop-a', 'c-cx-complaints', {
        learning_mode: 'sequential',
        optional_lesson_ids: lessonIds,
      }),
      400,
      'invalid_course_settings',
    );
    const saved = await groupsApi.saveCourseSettings('g-lop-a', 'c-cx-complaints', {
      learning_mode: 'sequential',
      optional_lesson_ids: [],
    });
    expect(saved.learning_mode).toBe('sequential');

    // An has finished the first two lessons: the next one is open, the one after is locked.
    await signIn('an.nguyen@example.com');
    const course = await learnerApi.getCourse('c-cx-complaints');
    expect(course).toMatchObject({learning_mode: 'sequential', group_id: 'g-lop-a'});
    const lessons = course.modules.flatMap(module => module.lessons);
    expect(lessons.map(lesson => lesson.is_locked)).toEqual([false, false, false, true]);
    await expectApiError(learnerApi.getLesson(lessons[3]!.id), 403, 'lesson_locked');
    expect((await learnerApi.getLesson(lessons[2]!.id)).group_id).toBe('g-lop-a');
  });

  it('lists the group certificates for the group admin and signs a download link', async () => {
    await signIn('groupadmin@example.com');
    const list = await groupsApi.listCertificates('g-lop-a');
    expect(list.count).toBeGreaterThan(0);
    expect(list.results[0]).toMatchObject({status: 'ready', learner_email: expect.any(String)});
    const link = await groupsApi.getCertificateDownload('g-lop-a', list.results[0]!.id);
    expect(link.url).toMatch(/^blob:/);
    const filtered = await groupsApi.listCertificates('g-lop-a', {course: 'c-cx-101'});
    expect(filtered.results.every(row => row.course_id === 'c-cx-101')).toBe(true);
  });
});

describe('group admin (§8)', () => {
  it('hides other groups (404) and refuses members (403)', async () => {
    await signIn('an.nguyen@example.com');
    await expectApiError(groupsApi.getGroup('g-lop-b'), 404, 'group_not_found');
    await expectApiError(groupsApi.updateGroup('g-lop-a', {name: 'X'}), 403, 'permission_denied');
  });

  it('stores a group accent color (#RRGGBB, any case), clears it with null, refuses a bad one', async () => {
    await signIn('groupadmin@example.com');
    expect((await groupsApi.getGroup('g-lop-a')).accent_color).toBeNull();

    const saved = await groupsApi.updateGroup('g-lop-a', {accent_color: '#2563EB'});
    expect(saved.accent_color).toBe('#2563eb');
    const listed = (await groupsApi.listGroups()).results;
    expect(listed.find(group => group.id === 'g-lop-a')?.accent_color).toBe('#2563eb');
    expect(listed.find(group => group.id === 'g-lop-b')?.accent_color).toBeNull();

    // Other fields stay put when only the color changes, and the color stays when only they do.
    const renamed = await groupsApi.updateGroup('g-lop-a', {description: 'Mô tả mới'});
    expect(renamed).toMatchObject({accent_color: '#2563eb', description: 'Mô tả mới'});

    for (const bad of ['blue', '#12345', '#2563e', 'rgb(1,2,3)']) {
      const error = await expectApiError(
        groupsApi.updateGroup('g-lop-a', {accent_color: bad}),
        400,
        'validation_error',
      );
      expect(error.fields).toHaveProperty('accent_color');
    }
    expect((await groupsApi.getGroup('g-lop-a')).accent_color).toBe('#2563eb');

    expect((await groupsApi.updateGroup('g-lop-a', {accent_color: null})).accent_color).toBeNull();
  });

  it('pages, searches (accent-insensitive) and filters learners', async () => {
    await signIn('groupadmin@example.com');
    const firstPage = await learnersApi.list({group: 'g-lop-a', pageSize: 10});
    expect(firstPage.count).toBeGreaterThan(20);
    expect(firstPage.next).toContain('page=2');

    const search = await learnersApi.list({group: 'g-lop-a', search: 'nguyen van an'});
    expect(search.results.map(l => l.email)).toContain('an.nguyen@example.com');

    const blocked = await learnersApi.list({group: 'g-lop-a', status: 'blocked'});
    expect(blocked.results.every(l => l.status === 'blocked')).toBe(true);
  });

  it('adds learners (invitation sent) until the seat limit', async () => {
    await signIn('groupadmin@example.com');
    const added = await learnersApi.add({
      group: 'g-lop-b',
      email: 'moi@example.com',
      full_name: 'Lê Thị Mới',
    });
    expect(added.status).toBe('pending');
    expect(outbox.at(-1)?.link).toContain('/set-password?uid=');

    await expectApiError(
      learnersApi.add({group: 'g-lop-b', email: 'moi@example.com', full_name: 'Lê Thị Mới'}),
      409,
      'already_member',
    );
    // Lớp B: 5 seats, 2 used by the seed → 3 can join, the 4th is refused.
    await learnersApi.add({group: 'g-lop-b', email: 'hai@example.com', full_name: 'Hai'});
    await learnersApi.add({group: 'g-lop-b', email: 'ba@example.com', full_name: 'Ba'});
    await expectApiError(
      learnersApi.add({group: 'g-lop-b', email: 'bon@example.com', full_name: 'Bốn'}),
      409,
      'seat_limit_reached',
    );
  });

  it('blocks, protects the group admin, resends only to pending learners', async () => {
    await signIn('groupadmin@example.com');
    await learnersApi.block('g-lop-a', 'u-an');
    expect((await learnersApi.get('g-lop-a', 'u-an')).status).toBe('blocked');
    await expectApiError(learnersApi.remove('g-lop-a', 'u-groupadmin'), 400, 'cannot_target_self');
    await expectApiError(
      learnersApi.resendInvitation('g-lop-b', 'u-binh'),
      409,
      'already_activated',
    );
    await learnersApi.resendInvitation('g-lop-b', 'u-dung');
  });

  it('imports a CSV, skipping existing members', async () => {
    await signIn('groupadmin@example.com');
    const csv = 'email,full_name\nan.nguyen@example.com,Nguyễn Văn An\nmoi1@example.com,Mới Một\n';
    const result = await learnersApi.import('g-lop-a', new File([csv], 'hoc-vien.csv'));
    expect(result).toMatchObject({
      added: 1,
      skipped: [{email: 'an.nguyen@example.com', reason: 'already_member'}],
    });
  });

  it('manages topics and course topics', async () => {
    makeCourseAdmin('g-lop-a', 'u-groupadmin');
    await signIn('groupadmin@example.com');
    const topic = await groupsApi.createTopic('g-lop-a', 'Mới');
    await expectApiError(groupsApi.createTopic('g-lop-a', 'Mới'), 409, 'topic_exists');
    const course = await groupsApi.setCourseTopics('g-lop-a', 'c-cx-standards', [topic.id]);
    expect(course.topics).toEqual([topic]);
    await expectApiError(
      groupsApi.setCourseTopics('g-lop-a', 'c-cx-standards', ['t-leadership']),
      400,
      'topic_not_in_group',
    );
  });

  it('library: 3-step upload, download link, delete rights', async () => {
    await signIn('an.nguyen@example.com');
    const ticket = await apiRequest<{
      id: string;
      upload_url: string;
      headers: Record<string, string>;
    }>(endpoints.libraryUploadUrl('g-lop-a'), {
      method: 'POST',
      body: {filename: 'ghi-chu.pdf', content_type: 'application/pdf', size: 3},
    });
    await expectApiError(
      apiRequest(endpoints.libraryConfirm('g-lop-a', ticket.id), {method: 'POST'}),
      400,
      'upload_not_found',
    );
    await fetch(ticket.upload_url, {method: 'PUT', headers: ticket.headers, body: 'pdf'});
    const file = await apiRequest<{id: string; can_delete: boolean}>(
      endpoints.libraryConfirm('g-lop-a', ticket.id),
      {method: 'POST'},
    );
    expect(file.can_delete).toBe(true);

    const link = await libraryApi.getDownloadLink('g-lop-a', file.id);
    expect(link.expires_in).toBe(300);
    await expectApiError(libraryApi.remove('g-lop-a', 'f-1'), 403, 'permission_denied');
    await libraryApi.remove('g-lop-a', file.id);
  });
});

describe('profile & support (proposed)', () => {
  const image = (bytes: Uint8Array, type: string) => new Blob([bytes as BlobPart], {type});

  it('takes an avatar only when its bytes are a sane JPEG / PNG / WebP', async () => {
    await signIn('an.nguyen@example.com');
    const me = await authApi.uploadAvatar(image(pngBytes(512, 512), 'image/png'));
    expect(me.avatarUrl).toMatch(/^data:image\/png;base64,/);
    // The bytes decide, not the declared type.
    const webp = await authApi.uploadAvatar(image(webpExtendedBytes(256, 256), 'image/jpeg'));
    expect(webp.avatarUrl).toMatch(/^data:image\/webp;base64,/);
    expect((await authApi.me()).avatarUrl).toBe(webp.avatarUrl);

    for (const [bytes, type] of [
      [svgBytes(), 'image/png'],
      [exeBytes(), 'image/jpeg'],
      [pngBytes(64, 64), 'image/png'], // too small
      [pngBytes(40_000, 40_000), 'image/png'], // a decompression bomb header
      [new Uint8Array(1024 * 1024 + 1), 'image/png'], // over 1 MB
    ] as const) {
      const error = await expectApiError(
        authApi.uploadAvatar(image(bytes, type)),
        400,
        'validation_error',
      );
      expect(error.fields).toHaveProperty('image');
    }

    expect((await authApi.removeAvatar()).avatarUrl).toBeNull();
  });

  it("lists the admins of the learner's groups, not of groups they run or are blocked in", async () => {
    await signIn('binh.tran@example.com');
    const binh = (await supportApi.listContacts()).results;
    expect(binh.map(contact => contact.group.name)).toEqual([GROUP_B, GROUP_A]);
    expect(binh[0]?.admin).toEqual({
      full_name: 'Trần Văn Quản Lý',
      email: 'groupadmin@example.com',
    });

    await signIn('groupadmin@example.com');
    expect((await supportApi.listContacts()).results).toEqual([]);
    await signIn('chi.le@example.com');
    expect((await supportApi.listContacts()).results).toEqual([]);
  });
});

describe('employee code (proposed)', () => {
  it('is shown, searched and sorted wherever learners are listed, and on /me', async () => {
    await signIn('groupadmin@example.com');
    const found = await learnersApi.list({group: 'g-lop-a', search: 'xyz-1002'});
    expect(found.results.map(l => [l.email, l.eid])).toEqual([
      ['binh.tran@example.com', 'XYZ-1002'],
    ]);

    const byCode = (await learnersApi.list({group: 'g-lop-a', ordering: 'eid'})).results;
    expect(byCode[0]?.eid).toBe('XYZ-1001');
    const all = await learnersApi.list({
      group: 'g-lop-a',
      ordering: '-eid',
      pageSize: 100,
    });
    const codes = all.results.map(l => l.eid ?? null);
    // Learners without a code come last, whichever way the list is sorted.
    expect(codes.indexOf(null)).toBeGreaterThan(0);
    expect(codes.slice(codes.indexOf(null)).every(code => code === null)).toBe(true);

    const report = await reportsApi.listCourseLearners('g-lop-a', 'c-cx-complaints', {
      search: 'XYZ-1001',
    });
    expect(report.results.map(r => r.learner)).toEqual([
      expect.objectContaining({email: 'an.nguyen@example.com', eid: 'XYZ-1001'}),
    ]);

    await signIn('an.nguyen@example.com');
    expect((await authApi.me()).employeeCode).toBe('XYZ-1001');
    await signIn('trang.dang@example.com');
    expect((await authApi.me()).employeeCode).toBeNull();
  });

  it('is optional, trimmed, at most 50 characters and unique within a group', async () => {
    await signIn('groupadmin@example.com');
    const added = await learnersApi.add({
      group: 'g-lop-b',
      email: 'ld1@example.com',
      full_name: 'Lãnh Đạo Một',
      eid: '  LD-01  ',
    });
    expect(added.eid).toBe('LD-01');
    const without = await learnersApi.add({
      group: 'g-lop-b',
      email: 'ld2@example.com',
      full_name: 'Lãnh Đạo Hai',
    });
    expect(without.eid).toBeNull();

    // Same code in the same group (any case) → 409, with the field named.
    const taken = await expectApiError(
      learnersApi.add({
        group: 'g-lop-b',
        email: 'ld3@example.com',
        full_name: 'Lãnh Đạo Ba',
        eid: 'ld-01',
      }),
      409,
      'eid_taken',
    );
    expect(taken.fields).toHaveProperty('eid');
    const tooLong = await expectApiError(
      learnersApi.add({
        group: 'g-lop-b',
        email: 'ld3@example.com',
        full_name: 'Lãnh Đạo Ba',
        eid: 'x'.repeat(51),
      }),
      400,
      'validation_error',
    );
    expect(tooLong.fields).toHaveProperty('eid');

    // Another group may use it: the rule is per group.
    const elsewhere = await learnersApi.update('g-lop-a', 'u-an', {eid: 'LD-01'});
    expect(elsewhere.eid).toBe('LD-01');
    // Bình is in both groups: her new code must be free in each (Chi has XYZ-1003 in lớp A).
    await expectApiError(
      learnersApi.update('g-lop-b', 'u-binh', {eid: 'XYZ-1003'}),
      409,
      'eid_taken',
    );

    // Only the fields sent change; null or '' clears the code.
    const renamed = await learnersApi.update('g-lop-a', 'u-an', {full_name: 'Nguyễn Văn An Mới'});
    expect(renamed).toMatchObject({full_name: 'Nguyễn Văn An Mới', eid: 'LD-01'});
    const kept = await learnersApi.update('g-lop-a', 'u-an', {eid: 'XYZ-1001'});
    expect(kept).toMatchObject({full_name: 'Nguyễn Văn An Mới', eid: 'XYZ-1001'});
    expect((await learnersApi.update('g-lop-a', 'u-an', {eid: ''})).eid).toBe(null);
    expect((await learnersApi.update('g-lop-a', 'u-binh', {eid: null})).eid).toBeNull();

    // One account, one code: the change shows in every group the learner is in.
    expect((await learnersApi.get('g-lop-b', 'u-binh')).eid).toBeNull();
  });

  it('imports an optional eid column, refusing clashes row by row', async () => {
    await signIn('groupadmin@example.com');
    const template = await learnersApi.downloadImportTemplate('csv');
    expect(await template.blob.text()).toContain('eid');

    const clashing =
      'email,full_name,eid\n' +
      'moi1@example.com,Mới Một,XYZ-1001\n' + // An has it in lớp A
      'moi2@example.com,Mới Hai,NV-9\n' +
      'moi3@example.com,Mới Ba,nv-9\n' + // same as row 3
      'moi4@example.com,Mới Bốn,\n';
    const error = await expectApiError(
      learnersApi.import('g-lop-a', new File([clashing], 'hoc-vien.csv')),
      400,
      'invalid_import_file',
    );
    expect(Object.keys(error.fields).sort()).toEqual(['row_2', 'row_4']);

    const ok =
      'email,full_name,eid\n' + 'moi2@example.com,Mới Hai,NV-9\n' + 'moi4@example.com,Mới Bốn,\n';
    expect(await learnersApi.import('g-lop-a', new File([ok], 'hoc-vien.csv'))).toMatchObject({
      added: 2,
    });
    const added = await learnersApi.list({group: 'g-lop-a', search: 'moi'});
    expect(Object.fromEntries(added.results.map(l => [l.email, l.eid]))).toEqual({
      'moi2@example.com': 'NV-9',
      'moi4@example.com': null,
    });

    // Files without the column still import.
    const old = 'email,full_name\nmoi5@example.com,Mới Năm\n';
    expect(await learnersApi.import('g-lop-a', new File([old], 'hoc-vien.csv'))).toMatchObject({
      added: 1,
    });
  });
});
