/**
 * Contract tests: the app's real API layer (authFetch, OAuth, feature APIs) against the mock
 * backend, run in Node. They check that both follow docs/LMS-frontend-integration.md.
 */
import {setupServer} from 'msw/node';
import {afterAll, afterEach, beforeAll, describe, expect, it} from 'vitest';
import {reportsApi} from '@/features/admin-dashboard/api/reportsApi';
import {groupsApi} from '@/features/admin-groups/api/groupsApi';
import {staffApi} from '@/features/admin-staff/api/staffApi';
import {libraryApi} from '@/features/admin-library/api/libraryApi';
import {learnersApi} from '@/features/admin-users/api/learnersApi';
import {authApi} from '@/features/auth/api/authApi';
import {learnerApi} from '@/features/learner/api/learnerApi';
import {apiUrl} from '@/lib/api/authFetch';
import {endpoints} from '@/lib/api/endpoints';
import {ApiError} from '@/lib/api/errors';
import {apiRequest} from '@/lib/api/request';
import {tokenStore} from '@/lib/auth/tokenStore';
import {scorm12Defaults} from '@/lib/scorm/model12';
import {SCORM_TOKEN_HEADER, type ScormAttemptState} from '@/lib/scorm/protocol';
import {ScormRuntime, type Scorm12Api} from '@/lib/scorm/runtime';
import {MOCK_PASSWORD} from './data/seed';
import {resetDb} from './db';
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
    expect(me.adminGroups.map(group => group.name)).toEqual(['Lớp A', 'Lớp B']);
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
    expect(courses.count).toBe(3);
    expect(courses.results.find(c => c.id === 'c-cx-101')).toMatchObject({
      status: 'completed',
      percent: 100,
    });

    const course = await learnerApi.getCourse('c-cx-complaints');
    const statuses = course.modules.flatMap(m => m.lessons.map(l => l.status));
    expect(statuses).toEqual(['completed', 'completed', 'in_progress', 'not_started']);
    await expectApiError(learnerApi.getCourse('c-cx-journey'), 404, 'course_not_found');

    const paths = await learnerApi.listLearningPaths();
    expect(paths.results.map(p => p.id)).toEqual(['lp-cx-foundation', 'lp-cx-service']);
    expect(paths.results[1]?.courses.map(c => c.id)).toEqual(['c-cx-complaints']);
  });

  it('a learner in one group is assigned 8–10 lessons', async () => {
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
      // binh.tran is in two groups: 9 + 10 lessons.
      const [min, max] = email.startsWith('binh') ? [19, 19] : [8, 10];
      expect(total).toBeGreaterThanOrEqual(min);
      expect(total).toBeLessThanOrEqual(max);
      tokenStore.clear();
    }
  });

  it('a learner blocked in their only group sees no course', async () => {
    await signIn('chi.le@example.com');
    expect((await learnerApi.listCourses()).count).toBe(0);
  });
});

describe('lesson content & progress (phase 2, proposed)', () => {
  it('serves a video lesson and counts watched seconds until 90%', async () => {
    await signIn('an.nguyen@example.com');
    const lesson = await learnerApi.getLesson('c-cx-complaints-m2-l1');
    expect(lesson).toMatchObject({kind: 'video', status: 'in_progress', scorm: null});
    expect(lesson.video).toMatchObject({state: 'ready', duration_seconds: 21, position_seconds: 8});
    expect(lesson.video?.playlist_url).toMatch(/\.m3u8$/);

    const input = {position_seconds: 13, watched_seconds: 5, duration_seconds: 21};
    expect(await learnerApi.reportVideoProgress(lesson.id, input)).toEqual({
      status: 'in_progress',
      percent: 61,
      position_seconds: 13,
    });
    // Seeking to the end does not count; watching does. Done from 90%, restarts next time.
    const done = await learnerApi.reportVideoProgress(lesson.id, {
      position_seconds: 21,
      watched_seconds: 10,
      duration_seconds: 21,
    });
    expect(done).toEqual({status: 'completed', percent: 100, position_seconds: 0});
    expect((await learnerApi.getCourse('c-cx-complaints')).percent).toBe(75);

    await expectApiError(
      learnerApi.reportVideoProgress(lesson.id, {...input, watched_seconds: -1}),
      400,
      'validation_error',
    );
    await expectApiError(
      learnerApi.reportVideoProgress('c-cx-complaints-m1-l2', input),
      400,
      'lesson_not_video',
    );
    await expectApiError(learnerApi.getLesson('c-cx-journey-m1-l1'), 404, 'lesson_not_found');
  });

  it('shows a video that is still encoding as processing, without a stream', async () => {
    await signIn('binh.tran@example.com');
    const lesson = await learnerApi.getLesson('c-cx-measure-m1-l3');
    expect(lesson.video).toMatchObject({state: 'processing', playlist_url: null});
  });

  it('launches SCORM, runs the 1.2 API in the player and records the result', async () => {
    await signIn('groupadmin@example.com');
    const lessonId = 'c-cx-101-m1-l3';
    expect(await learnerApi.getLesson(lessonId)).toMatchObject({
      kind: 'scorm',
      status: 'not_started',
      scorm: {version: '1.2'},
    });

    const launch = await learnerApi.launchScorm(lessonId);
    const playerUrl = new URL(launch.player_url);
    expect(playerUrl.pathname).toBe('/scorm-player/index.html');
    const attemptId = playerUrl.searchParams.get('attempt') as string;
    const token = playerUrl.searchParams.get('token') as string;
    expect(attemptId).toBe(launch.attempt_id);
    expect((await learnerApi.getLesson(lessonId)).status).toBe('in_progress');

    // The player authenticates with the attempt token only (plain fetch, no OAuth).
    const playerFetch = (path: string, init: RequestInit = {}, playerToken = token) =>
      fetch(apiUrl(path), {
        ...init,
        headers: {[SCORM_TOKEN_HEADER]: playerToken, 'Content-Type': 'application/json'},
      });
    expect((await playerFetch(endpoints.scormAttempt(attemptId), {}, 'stale')).status).toBe(401);
    const state = (await (
      await playerFetch(endpoints.scormAttempt(attemptId))
    ).json()) as ScormAttemptState;
    expect(state).toMatchObject({version: '1.2', entry: 'ab-initio', cmi: {}});
    expect(state.learner.name).toBe('Trần Văn Quản Lý');

    const runtime = new ScormRuntime({
      version: '1.2',
      initialValues: scorm12Defaults({
        learner: state.learner,
        saved: state.cmi,
        entry: state.entry,
        totalTime: state.total_time,
      }),
      send: async payload => {
        const response = await playerFetch(endpoints.scormCommit(attemptId), {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(String(response.status));
      },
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

    // Next session resumes with the saved data and the accumulated time.
    const again = await learnerApi.launchScorm(lessonId);
    expect(again.attempt_id).toBe(attemptId);
    const resumed = (await (
      await playerFetch(
        endpoints.scormAttempt(attemptId),
        {},
        new URL(again.player_url).searchParams.get('token') as string,
      )
    ).json()) as ScormAttemptState;
    expect(resumed).toMatchObject({entry: 'resume', total_time: '0000:01:30.00'});
    expect(resumed.cmi['cmi.core.lesson_location']).toBe('4');
  });
});

describe('surveys & certificates (phase 3, proposed)', () => {
  const surveyLesson = 'c-cx-complaints-m2-l2';

  it('submits a survey once, checks each question, mails a copy and completes the lesson', async () => {
    await signIn('an.nguyen@example.com');
    const lesson = await learnerApi.getLesson(surveyLesson);
    expect(lesson.kind).toBe('survey');
    expect(lesson.survey?.questions.map(q => q.kind)).toEqual(['single', 'multiple', 'text']);
    expect(lesson.survey?.response).toBeNull();

    const invalid = await expectApiError(
      learnerApi.submitSurvey(surveyLesson, []),
      400,
      'validation_error',
    );
    expect(Object.keys(invalid.fields)).toEqual(['cpl-rating', 'cpl-story']);

    const answers = [
      {question_id: 'cpl-rating', text: null, option_ids: ['cpl-rating-2']},
      {question_id: 'cpl-apply', text: null, option_ids: ['cpl-apply-1']},
      {question_id: 'cpl-story', text: 'Nghe hết rồi mới giải thích.', option_ids: []},
    ];
    expect(await learnerApi.submitSurvey(surveyLesson, answers)).toMatchObject({
      status: 'completed',
      percent: 100,
      answers,
    });
    expect(outbox.at(-1)).toMatchObject({
      to: 'an.nguyen@example.com',
      subject: 'Câu trả lời khảo sát: Đánh giá cuối khoá',
    });
    expect(outbox.at(-1)?.body).toContain('Hữu ích');
    expect((await learnerApi.getLesson(surveyLesson)).survey?.response?.answers).toEqual(answers);
    await expectApiError(
      learnerApi.submitSurvey(surveyLesson, answers),
      409,
      'survey_already_submitted',
    );
  });

  it('issues a certificate when the last lesson completes, lists it and links the PDF', async () => {
    await signIn('an.nguyen@example.com');
    expect((await learnerApi.getCourse('c-cx-complaints')).certificate).toBeNull();
    await learnerApi.reportVideoProgress('c-cx-complaints-m2-l1', {
      position_seconds: 21,
      watched_seconds: 21,
      duration_seconds: 21,
    });
    await learnerApi.submitSurvey(surveyLesson, [
      {question_id: 'cpl-rating', text: null, option_ids: ['cpl-rating-1']},
      {question_id: 'cpl-story', text: 'Ổn.', option_ids: []},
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
    expect(all.groups.map(g => g.name)).toEqual(['Lớp A', 'Lớp B']);
    expect(all.courses).toHaveLength(6);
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
    await learnerApi.reportVideoProgress('c-cx-complaints-m2-l1', {
      position_seconds: 21,
      watched_seconds: 21,
      duration_seconds: 21,
    });
    await learnerApi.submitSurvey(surveyLesson, [
      {question_id: 'cpl-rating', text: null, option_ids: ['cpl-rating-1']},
      {question_id: 'cpl-story', text: 'Ổn.', option_ids: []},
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
      ['c-cx-101'],
      ['c-cx-complaints'],
    ]);
    expect(binh.other_courses.map(c => c.id)).toEqual(['c-cx-standards']);
    expect(binh.summary).toMatchObject({total: 3, completed: 2, in_progress: 1, certificates: 2});
    await expectApiError(
      reportsApi.getLearnerProgress('g-lop-b', 'u-an'),
      404,
      'learner_not_found',
    );
  });

  it('sums survey answers, lists each response and exports a CSV', async () => {
    await signIn('groupadmin@example.com');
    const results = await reportsApi.getSurveyResults('g-lop-a', surveyLesson);
    expect(results.responses).toBeGreaterThan(0);
    const [rating, apply, story] = results.questions;
    expect(rating?.options.reduce((sum, o) => sum + o.count, 0)).toBe(results.responses);
    expect(apply?.kind).toBe('multiple');
    expect(story?.latest_texts.length).toBeLessThanOrEqual(5);

    const list = await reportsApi.listSurveyResponses('g-lop-a', surveyLesson, {pageSize: 100});
    expect(list.count).toBe(results.responses);
    const times = list.results.map(r => r.submitted_at);
    expect(times).toEqual([...times].sort().reverse());

    const link = await reportsApi.getSurveyExport('g-lop-a', surveyLesson);
    const csv = await (await fetch(link.url)).text();
    expect(csv.split('\r\n')).toHaveLength(results.responses + 1);
    expect(csv).toContain('Bạn đánh giá khoá học thế nào?');

    await expectApiError(
      reportsApi.getSurveyResults('g-lop-a', 'c-cx-101-m1-l1'),
      404,
      'survey_not_found',
    );
  });
});

describe('staff & module permissions (proposed)', () => {
  const groupAdminOf = async (groupId: string) =>
    (await staffApi.scopeOptions()).groups.find(group => group.id === groupId)?.admin?.id ?? null;

  it('lists staff for the master admin only; /me carries the new roles', async () => {
    await signIn('master@example.com');
    expect((await authApi.me()).roles).toEqual(['master_admin']);
    const all = await staffApi.list({});
    expect(all.results.map(member => [member.full_name, member.status])).toEqual([
      ['Bùi Quốc Huy', 'locked'],
      ['Đặng Thu Trang', 'active'],
      ['Đỗ Ngọc Hà', 'pending'],
      ['Trần Văn Quản Lý', 'active'],
    ]);
    const groupAdmins = await staffApi.list({module: 'groups'});
    expect(groupAdmins.results.map(member => member.id)).toEqual(['u-groupadmin']);
    expect(groupAdmins.results[0]?.groups.map(group => group.name)).toEqual(['Lớp A', 'Lớp B']);
    const [trang] = (await staffApi.list({search: 'TRANG', status: 'active'})).results;
    expect(trang?.courses.map(course => course.id).sort()).toEqual(['c-cx-101', 'c-cx-complaints']);

    await signIn('trang.dang@example.com');
    expect((await authApi.me()).roles).toEqual(['course_admin']);
    await expectApiError(staffApi.list({}), 403, 'permission_denied');
    await signIn('groupadmin@example.com');
    await expectApiError(staffApi.scopeOptions(), 403, 'permission_denied');
    await expectApiError(signIn('huy.bui@example.com'), 400, 'invalid_grant');
  });

  it('adds staff: new emails are invited, existing accounts keep their name', async () => {
    await signIn('master@example.com');
    const created = await staffApi.add({
      email: 'Moi.Staff@Example.com',
      full_name: 'Lê Thị Mới',
      group_ids: [],
      course_ids: ['c-cx-voc'],
    });
    expect(created).toMatchObject({email: 'moi.staff@example.com', status: 'pending'});
    expect(outbox.map(mail => mail.to)).toEqual(['moi.staff@example.com']);

    const learner = await staffApi.add({
      email: 'an.nguyen@example.com',
      full_name: 'Tên khác',
      group_ids: [],
      course_ids: ['c-cx-101'],
    });
    expect(learner).toMatchObject({full_name: 'Nguyễn Văn An', status: 'active'});
    expect(outbox).toHaveLength(1);

    await expectApiError(
      staffApi.add({
        email: 'an.nguyen@example.com',
        full_name: 'An',
        group_ids: [],
        course_ids: ['c-cx-voc'],
      }),
      409,
      'already_staff',
    );
    const error = await expectApiError(
      staffApi.add({email: 'x@example.com', full_name: 'X', group_ids: [], course_ids: []}),
      400,
      'validation_error',
    );
    expect(error.fields.permissions).toBeTruthy();
  });

  it('moves a group to its new admin, frees groups on removal', async () => {
    await signIn('master@example.com');
    const trang = await staffApi.setPermissions('u-trang', {
      group_ids: ['g-lop-b'],
      course_ids: ['c-cx-101'],
    });
    expect(trang.groups.map(group => group.id)).toEqual(['g-lop-b']);
    expect((await staffApi.get('u-groupadmin')).groups.map(group => group.id)).toEqual(['g-lop-a']);
    expect(await groupAdminOf('g-lop-b')).toBe('u-trang');

    await signIn('trang.dang@example.com');
    expect((await authApi.me()).roles).toEqual(['group_admin', 'course_admin', 'learner']);

    await signIn('master@example.com');
    await staffApi.remove('u-trang');
    expect(await groupAdminOf('g-lop-b')).toBeNull();
    await expectApiError(staffApi.get('u-trang'), 404, 'staff_not_found');
    await expectApiError(staffApi.get('u-master'), 404, 'staff_not_found');
  });

  it('locks and unlocks accounts; resends only to pending, unlocked members', async () => {
    await signIn('master@example.com');
    await staffApi.lock('u-trang');
    await expectApiError(signIn('trang.dang@example.com'), 400, 'invalid_grant');
    await signIn('master@example.com');
    await staffApi.unlock('u-trang');
    await expectApiError(staffApi.resendInvitation('u-trang'), 409, 'already_activated');
    await staffApi.resendInvitation('u-ha');
    expect(outbox.map(mail => mail.to)).toEqual(['ha.do@example.com']);
    await staffApi.lock('u-ha');
    await expectApiError(staffApi.resendInvitation('u-ha'), 409, 'account_locked');
    await signIn('trang.dang@example.com');
  });
});

describe('group admin (§8)', () => {
  it('hides other groups (404) and refuses members (403)', async () => {
    await signIn('an.nguyen@example.com');
    await expectApiError(groupsApi.getGroup('g-lop-b'), 404, 'group_not_found');
    await expectApiError(groupsApi.updateGroup('g-lop-a', {name: 'X'}), 403, 'permission_denied');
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
