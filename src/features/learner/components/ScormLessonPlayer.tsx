import {useEffect, useRef, useState} from 'react';
import {CircleAlert} from 'lucide-react';
import {content} from '@/content/vi';
import {isPlayerMessage} from '@/lib/scorm/protocol';
import {useApplyLessonProgress, useRefreshLearnerProgress, useScormLaunch} from '../api/queries';
import {PlayerLoading, PlayerMessage} from './LessonPlayer';

/**
 * The player page runs on the backend origin, next to the package (SAD 5.5), so the content
 * cannot reach the app. Sandbox: scripts, forms, pop-ups and downloads, but no navigating the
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

/** The player's last commit goes out as the iframe closes; refetch progress after it. */
const FINAL_COMMIT_GRACE_MS = 1500;

export interface ScormLessonPlayerProps {
  lessonId: string;
  title: string;
}

/**
 * SCORM lesson (fills the player box): launches the attempt, embeds the player page and
 * listens for its progress messages — accepted only from that iframe and its origin.
 */
export function ScormLessonPlayer({lessonId, title}: ScormLessonPlayerProps) {
  const copy = content.learner.lesson.player;
  const launch = useScormLaunch(lessonId, true);
  const apply = useApplyLessonProgress();
  const refresh = useRefreshLearnerProgress();
  const frameRef = useRef<HTMLIFrameElement>(null);
  // A start-up failure belongs to one launch; a retry relaunches with a new token (URL).
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const playerUrl = launch.data?.player_url;

  useEffect(() => {
    if (!playerUrl) return;
    const origin = new URL(playerUrl, window.location.href).origin;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== frameRef.current?.contentWindow) return;
      if (!isPlayerMessage(event.data)) return;
      if (event.data.type === 'commit') apply(lessonId, event.data);
      else setFailedUrl(playerUrl);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [playerUrl, lessonId, apply]);

  useEffect(() => () => void window.setTimeout(refresh, FINAL_COMMIT_GRACE_MS), [refresh]);

  if (launch.isPending) return <PlayerLoading />;
  if (launch.isError || (playerUrl && failedUrl === playerUrl)) {
    return (
      <PlayerMessage
        icon={CircleAlert}
        {...copy.scormError}
        onRetry={() => void launch.refetch()}
      />
    );
  }
  return (
    <iframe
      ref={frameRef}
      key={playerUrl}
      src={playerUrl}
      title={copy.scormFrameTitle(title)}
      sandbox={SANDBOX}
      allow="fullscreen; autoplay; clipboard-write"
      className="size-full border-0 bg-black"
    />
  );
}
