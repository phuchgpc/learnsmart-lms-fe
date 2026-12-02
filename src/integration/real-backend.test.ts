/**
 * Smoke test of the real backend (not the mock): the app's own API layer against a running
 * backend seeded with `make seed`. Skipped unless VITE_RUN_BACKEND_IT=1:
 *
 *   docker run --rm --network host -e HOME=/tmp -e VITE_RUN_BACKEND_IT=1 \
 *     -e VITE_API_URL=http://localhost:8000 -v "$PWD":/app -w /app node:22-alpine \
 *     npx vitest run src/integration
 *
 * (--network host: the backend refuses the Host `host.docker.internal`.)
 */
import {beforeAll, describe, expect, it} from 'vitest';
import {surveysApi} from '@/features/admin-surveys/api/surveysApi';
import {groupsApi} from '@/features/admin-groups/api/groupsApi';
import {learnersApi} from '@/features/admin-users/api/learnersApi';
import {authApi} from '@/features/auth/api/authApi';
import {learnerApi} from '@/features/learner/api/learnerApi';
import type {LessonDetail} from '@/features/learner/model/types';
import {env} from '@/config/env';
import {tokenStore} from '@/lib/auth/tokenStore';
import {ApiError} from '@/lib/api/errors';
import {ScormRuntime, type Scorm12Api} from '@/lib/scorm/runtime';

const PASSWORD = 'Passw0rd!dev';

describe.skipIf(import.meta.env.VITE_RUN_BACKEND_IT !== '1')('real backend', () => {
  const lessons: LessonDetail[] = [];

  beforeAll(async () => {
    await authApi.login({email: 'an.nguyen@example.com', password: PASSWORD});
    const {results} = await learnerApi.listCourses();
    for (const course of results) {
      const detail = await learnerApi.getCourse(course.id);
      for (const module of detail.modules) {
        for (const lesson of module.lessons) lessons.push(await learnerApi.getLesson(lesson.id));
      }
    }
  });

  it('signs in and reads /me and the learner catalogue', async () => {
    const me = await authApi.me();
    expect(me.roles).toContain('learner');
    expect(lessons.length).toBeGreaterThan(0);
    for (const lesson of lessons) {
      expect(lesson).toMatchObject({id: expect.any(String), course: {id: expect.any(String)}});
      expect(lesson.module.id).toBeTruthy();
    }
    console.info(
      'lessons:',
      lessons.map(l => `${l.kind}:${l.video?.ready ?? l.scorm?.ready ?? l.survey?.id ?? '-'}`),
    );
  });

  it('plays a ready video: playlist needs the Bearer token, progress is a PUT', async () => {
    const lesson = lessons.find(l => l.video?.ready);
    if (!lesson?.video) return console.info('no ready video in the seed: skipped');
    const url = `${env.apiUrl}${lesson.video.playlist_url}`;
    expect((await fetch(url)).status).toBe(401);
    const playlist = await fetch(url, {
      headers: {Authorization: `Bearer ${tokenStore.getAccess()}`},
    });
    // The seed has no encoded renditions on R2, so 404 `playlist_not_found` is expected there;
    // with a real encode it is the playlist.
    if (playlist.status === 200) expect(await playlist.text()).toContain('#EXTM3U');
    else expect(await playlist.json()).toMatchObject({code: 'playlist_not_found'});
    const progress = await learnerApi.reportVideoProgress(lesson.id, {position_seconds: 1});
    expect(progress).toMatchObject({
      status: expect.any(String),
      percent: expect.any(Number),
      last_position_seconds: 1,
    });
  });

  it('runs a SCORM lesson: launch, commit and terminate', async () => {
    const lesson = lessons.find(l => l.scorm?.ready);
    if (!lesson?.scorm) return console.info('no ready SCORM in the seed: skipped');
    const launch = await learnerApi.launchScorm(lesson.id);
    expect(launch.launch_url).toMatch(/^\/scorm\/run\//);
    expect(Object.keys(launch.cmi).length).toBeGreaterThan(3);

    const runtime = new ScormRuntime({
      version: launch.version === '1.2' ? '1.2' : '2004',
      initialValues: launch.cmi,
      send: (payload, {keepalive}) =>
        learnerApi.commitScorm(lesson.id, payload.cmi, {isFinal: payload.is_final, keepalive}),
    });
    if (launch.version === '1.2') {
      const api = runtime.createApi() as Scorm12Api;
      expect(api.LMSInitialize('')).toBe('true');
      api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
      api.LMSSetValue('cmi.core.session_time', '0000:00:05.00');
      expect(api.LMSCommit('')).toBe('true');
      expect(api.LMSFinish('')).toBe('true');
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    const run = await fetch(`${env.apiUrl}${launch.launch_url}`);
    expect(run.status).toBe(200);
  });

  it('rejects an incomplete survey with invalid_answers keyed by question', async () => {
    const lesson = lessons.find(l => l.survey && !l.survey.submitted_at);
    if (!lesson?.survey) return console.info('no open survey in the seed: skipped');
    const error = await learnerApi.submitSurvey(lesson.id, []).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({status: 400, code: 'invalid_answers'});
  });

  it('group admin: groups, learners and survey results', async () => {
    tokenStore.clear();
    await authApi.login({email: 'groupadmin@example.com', password: PASSWORD});
    const groups = await groupsApi.listGroups();
    expect(groups.results.length).toBeGreaterThan(0);
    const group = groups.results[0]!;
    expect((await learnersApi.list({group: group.id})).count).toBeGreaterThan(0);
    const surveys = await surveysApi.list(group.id);
    for (const item of surveys.results) {
      const summary = await surveysApi.get(group.id, item.id);
      expect(summary.questions.length).toBeGreaterThan(0);
    }
  });
});
