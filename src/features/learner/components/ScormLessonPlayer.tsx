import {useLayoutEffect, useRef} from 'react';
import {CircleAlert, Lock} from 'lucide-react';
import {content} from '@/content/vi';
import {hasErrorCode} from '@/lib/api/errors';
import {ScormRuntime, type Scorm12Api, type Scorm2004Api} from '@/lib/scorm/runtime';
import {learnerApi} from '../api/learnerApi';
import {useRefreshLearnerProgress, useScormLaunch} from '../api/queries';
import {PlayerLoading, PlayerMessage} from './LessonPlayer';

declare global {
  interface Window {
    API?: Scorm12Api;
    API_1484_11?: Scorm2004Api;
  }
}

/** Content that rarely commits is saved every minute (only when something changed). */
const AUTOSAVE_MS = 60_000;
/** Browsers refuse keepalive bodies over 64 KB; bigger final commits go without it. */
const KEEPALIVE_MAX_BYTES = 60_000;
/** Progress shown elsewhere (outline, lists) is refetched shortly after a commit. */
const REFRESH_DELAY_MS = 1500;

/**
 * The SCO is embedded from the backend (`/scorm/run/<token>/…`, proxied so it shares the SPA's
 * origin) and finds the LMS API on `window.parent`: this component defines it (doc §7.5).
 * Sandbox: scripts, same origin (required), forms, pop-ups and downloads, no navigating the
 * app away.
 */
const SANDBOX = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
  'allow-modals',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-downloads',
].join(' ');

export interface ScormLessonPlayerProps {
  lessonId: string;
  groupId?: string;
  title: string;
}

/**
 * SCORM lesson (fills the player box): opens the session (`launch`), seeds the run-time with
 * the returned `cmi`, mounts `window.API` / `window.API_1484_11`, then loads the package.
 * Commits go to `scorm/commit/`, the last one to `scorm/terminate/`.
 */
export function ScormLessonPlayer({lessonId, groupId, title}: ScormLessonPlayerProps) {
  const copy = content.learner.lesson.player;
  const launch = useScormLaunch(lessonId, groupId, true);
  const refresh = useRefreshLearnerProgress();
  const timer = useRef<number | undefined>(undefined);
  const data = launch.data;

  // A layout effect runs in the same commit that inserts the iframe, before the browser can
  // load the package, so the API always exists when the SCO looks for it.
  useLayoutEffect(() => {
    if (!data) return;
    const version = data.version === '1.2' ? '1.2' : '2004';
    const runtime = new ScormRuntime({
      version,
      initialValues: data.cmi,
      send: (payload, {keepalive}) =>
        learnerApi.commitScorm(lessonId, payload.cmi, {
          isFinal: payload.is_final,
          keepalive: keepalive && JSON.stringify(payload.cmi).length <= KEEPALIVE_MAX_BYTES,
          group: groupId,
        }),
      onCommit: ({ok}) => {
        if (!ok) return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(refresh, REFRESH_DELAY_MS);
      },
    });
    const api = runtime.createApi();
    if (version === '1.2') window.API = api as Scorm12Api;
    else window.API_1484_11 = api as Scorm2004Api;

    const autosave = window.setInterval(() => runtime.autosave(), AUTOSAVE_MS);
    const onPageHide = () => runtime.flush();
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.clearInterval(autosave);
      runtime.flush();
      if (window.API === api) delete window.API;
      if (window.API_1484_11 === api) delete window.API_1484_11;
      // The last commit goes out as the player closes; refetch progress after it.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(refresh, REFRESH_DELAY_MS);
    };
  }, [data, lessonId, groupId, refresh]);

  if (launch.isPending) return <PlayerLoading />;
  if (launch.isError) {
    if (hasErrorCode(launch.error, 'lesson_locked')) {
      const locked = content.learner.lesson.locked;
      return <PlayerMessage icon={Lock} title={locked.title} description={locked.description} />;
    }
    return (
      <PlayerMessage
        icon={CircleAlert}
        {...copy.scormError}
        onRetry={() => void launch.refetch()}
      />
    );
  }
  if (!data) return <PlayerLoading />;
  return (
    <iframe
      key={data.launch_url}
      // Same origin as the SPA (the backend's /scorm/ is proxied), token inside the path.
      src={data.launch_url}
      title={copy.scormFrameTitle(title)}
      sandbox={SANDBOX}
      allow="fullscreen; autoplay; clipboard-write"
      className="size-full border-0 bg-black"
    />
  );
}
