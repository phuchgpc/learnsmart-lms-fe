import {useEffect, useRef, type RefObject} from 'react';
import {learnerApi} from '../api/learnerApi';
import {useApplyLessonProgress} from '../api/queries';

/** SAD 5.4: progress goes to the API every 30 s while playing. */
const HEARTBEAT_MS = 30_000;
/** Resume only from a meaningful point, and not right at the end. */
const RESUME_MARGIN_SECONDS = 5;
/** A larger jump between two timeupdate events is a seek, not playback. */
const MAX_PLAYBACK_STEP_SECONDS = 2;

const tenth = (value: number) => Math.round(value * 10) / 10;

/**
 * Video tracking (SAD 5.4): resumes where the learner stopped, counts the seconds actually
 * played (seeking does not count) and reports them with the position — every 30 s while
 * playing, on pause / end, when the tab is hidden and when leaving (keepalive). A failed
 * report keeps its seconds for the next one.
 */
export function useVideoProgress(
  videoRef: RefObject<HTMLVideoElement | null>,
  {lessonId, resumeAt}: {lessonId: string; resumeAt: number},
) {
  const apply = useApplyLessonProgress();
  // Resume applies to the first load only, whatever the cache says later.
  const resumeRef = useRef(resumeAt);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let unsent = 0;
    let last = video.currentTime;
    let reportedPosition = -1;
    let hasResumed = false;
    let timer: number | undefined;

    const report = (keepalive = false) => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const position = tenth(video.currentTime);
      if (unsent < 0.5 && position === reportedPosition) return;
      const watched = tenth(unsent);
      unsent = 0;
      reportedPosition = position;
      learnerApi
        .reportVideoProgress(
          lessonId,
          {position_seconds: position, watched_seconds: watched, duration_seconds: tenth(duration)},
          {keepalive},
        )
        .then(progress => apply(lessonId, progress))
        .catch(() => {
          unsent += watched;
        });
    };

    const stopHeartbeat = () => window.clearInterval(timer);
    const onLoadedMetadata = () => {
      const resume = resumeRef.current;
      if (
        !hasResumed &&
        resume > RESUME_MARGIN_SECONDS &&
        resume < video.duration - RESUME_MARGIN_SECONDS
      ) {
        video.currentTime = resume;
      }
      hasResumed = true;
      last = video.currentTime;
    };
    const onTimeUpdate = () => {
      const step = video.currentTime - last;
      if (!video.paused && !video.seeking && step > 0 && step < MAX_PLAYBACK_STEP_SECONDS) {
        unsent += step;
      }
      last = video.currentTime;
    };
    const onSeeked = () => {
      last = video.currentTime;
    };
    const onPlay = () => {
      stopHeartbeat();
      timer = window.setInterval(() => report(), HEARTBEAT_MS);
    };
    const onStop = () => {
      stopHeartbeat();
      report();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') report(true);
    };
    const onPageHide = () => report(true);

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onStop);
    video.addEventListener('ended', onStop);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onStop);
      video.removeEventListener('ended', onStop);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      stopHeartbeat();
      report(true);
    };
  }, [videoRef, lessonId, apply]);
}
