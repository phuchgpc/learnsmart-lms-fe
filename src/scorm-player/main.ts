/**
 * SCORM player page (scorm-player/index.html). Not part of the SPA: in production the backend
 * serves it from its own origin next to the package files (SAD 5.5), because a SCO finds the
 * LMS by walking up `window.parent` for `API` (1.2) / `API_1484_11` (2004) — which only works
 * within one origin.
 *
 * URL: …/scorm-player/index.html?attempt=<id>&token=<attempt token>
 * 1. GET the attempt (learner, saved data, package entry) with the token.
 * 2. Expose the run-time API on this window and load the package in the inner iframe.
 * 3. Commits go to the API (autosave every minute; keepalive when the page closes); after each,
 *    the lesson progress is posted to the SPA (only to the origin the backend names).
 */
import {env} from '@/config/env';
import {scormPlayer as copy} from '@/content/vi/scormPlayer';
import {endpoints} from '@/lib/api/endpoints';
import {scorm12Defaults} from '@/lib/scorm/model12';
import {scorm2004Defaults} from '@/lib/scorm/model2004';
import {
  SCORM_TOKEN_HEADER,
  playerMessage,
  type PlayerMessage,
  type ScormAttemptState,
  type ScormCommitResult,
} from '@/lib/scorm/protocol';
import {ScormRuntime, type Scorm12Api, type Scorm2004Api} from '@/lib/scorm/runtime';

declare global {
  interface Window {
    API?: Scorm12Api;
    API_1484_11?: Scorm2004Api;
  }
}

const AUTOSAVE_MS = 60_000;
/** Browsers refuse keepalive bodies over 64 KB; bigger final commits go without it. */
const KEEPALIVE_MAX_BYTES = 60_000;

const statusEl = document.getElementById('status') as HTMLElement;
const frame = document.getElementById('content') as HTMLIFrameElement;
document.title = copy.documentTitle;
frame.title = copy.frameTitle;
statusEl.textContent = copy.loading;

async function start() {
  const params = new URLSearchParams(window.location.search);
  const attemptId = params.get('attempt');
  const token = params.get('token');
  if (!attemptId || !token) throw new Error('missing attempt or token');

  const auth = {[SCORM_TOKEN_HEADER]: token, Accept: 'application/json'};
  const response = await fetch(`${env.apiBaseUrl}${endpoints.scormAttempt(attemptId)}`, {
    headers: auth,
  });
  if (!response.ok) throw new Error(`attempt ${response.status}`);
  const state = (await response.json()) as ScormAttemptState;

  const notify = (message: PlayerMessage) => {
    if (window.parent !== window) window.parent.postMessage(message, state.parent_origin);
  };

  const common = {
    learner: state.learner,
    saved: state.cmi,
    entry: state.entry,
    totalTime: state.total_time,
  };
  const runtime = new ScormRuntime({
    version: state.version,
    initialValues:
      state.version === '1.2'
        ? scorm12Defaults({...common, masteryScore: state.passing_score ?? undefined})
        : scorm2004Defaults({...common, scaledPassingScore: state.passing_score ?? undefined}),
    async send(payload, {keepalive}) {
      const body = JSON.stringify(payload);
      const result = await fetch(`${env.apiBaseUrl}${endpoints.scormCommit(attemptId)}`, {
        method: 'POST',
        headers: {...auth, 'Content-Type': 'application/json'},
        body,
        keepalive: keepalive && body.length <= KEEPALIVE_MAX_BYTES,
      });
      if (!result.ok) throw new Error(`commit ${result.status}`);
      const progress = (await result.json()) as ScormCommitResult;
      notify(
        playerMessage<'commit'>({
          type: 'commit',
          attempt_id: attemptId,
          is_final: payload.is_final,
          ...progress,
        }),
      );
    },
  });

  const api = runtime.createApi();
  if (state.version === '1.2') window.API = api as Scorm12Api;
  else window.API_1484_11 = api as Scorm2004Api;

  window.setInterval(() => runtime.autosave(), AUTOSAVE_MS);
  window.addEventListener('pagehide', () => runtime.flush());

  frame.addEventListener('load', () => statusEl.setAttribute('hidden', ''), {once: true});
  frame.src = new URL(state.entry_url, window.location.href).href;
}

start().catch(() => {
  statusEl.textContent = copy.failed;
  const attemptId = new URLSearchParams(window.location.search).get('attempt') ?? '';
  // The parent origin is unknown here: tell only a same-origin parent (dev / mock).
  try {
    if (window.parent !== window && window.parent.location.origin === window.location.origin) {
      window.parent.postMessage(
        playerMessage<'error'>({type: 'error', attempt_id: attemptId}),
        window.location.origin,
      );
    }
  } catch {
    // cross-origin parent: the message on this page is all the learner gets
  }
});
