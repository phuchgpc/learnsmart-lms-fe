import {useEffect, useRef, type RefObject} from 'react';
import {learnerApi} from '../api/learnerApi';
import {useApplyLessonProgress} from '../api/queries';

/** Doc §7.7: the position goes to the API about every 10 s while playing. */
const HEARTBEAT_MS = 10_000;
/** Resume only from a meaningful point, and not right at the end. */
const RESUME_MARGIN_SECONDS = 5;

const tenth = (value: number) => Math.round(value * 10) / 10;

/**
 * Video tracking (doc §7.7): resumes where the learner stopped and reports the position every
 * 10 s while playing, on pause / end, when the tab is hidden and when leaving (keepalive). The
 * backend decides when the lesson is complete (90 % reached) and keeps the furthest point.
 */
export function useVideoProgress(
  videoRef: RefObject<HTMLVideoElement | null>,
  {lessonId, groupId, resumeAt}: {lessonId: string; groupId?: string; resumeAt: number},
) {
  const apply = useApplyLessonProgress();
  // Resume applies to the first load only, whatever the cache says later.
  const resumeRef = useRef(resumeAt);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let reportedPosition = -1;
    let hasResumed = false;
    let timer: number | undefined;

    const report = (keepalive = false) => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const position = tenth(video.currentTime);
      if (position === reportedPosition) return;
      reportedPosition = position;
      learnerApi
        .reportVideoProgress(lessonId, {position_seconds: position}, {keepalive, group: groupId})
        .then(progress => apply(lessonId, progress))
        .catch(() => {
          reportedPosition = -1; // sent again with the next report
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
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onStop);
    video.addEventListener('ended', onStop);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onStop);
      video.removeEventListener('ended', onStop);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      stopHeartbeat();
      report(true);
    };
  }, [videoRef, lessonId, groupId, apply]);
}
