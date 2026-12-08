import {useCallback, useEffect, useRef, type RefObject} from 'react';

/** Playing normally moves the playhead by well under this; a bigger jump is a seek. */
const JUMP_SECONDS = 1.5;

/**
 * "No seeking ahead" for a video (the course admin's `allow_seek` rule). Remembers the furthest
 * second reached by playing; `clamp` keeps our own controls behind it and a `seeking` listener
 * puts the playhead back when anything else (a keyboard shortcut of the browser) jumps ahead.
 * Rewinding stays free. The server does not check this: it is a UI rule.
 */
export function useSeekLimit(
  videoRef: RefObject<HTMLVideoElement | null>,
  resumeAt: number,
  allowSeek: boolean,
) {
  const reached = useRef(resumeAt);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || allowSeek) return;
    const onTimeUpdate = () => {
      if (!video.seeking && video.currentTime - reached.current < JUMP_SECONDS) {
        reached.current = Math.max(reached.current, video.currentTime);
      }
    };
    const onSeeking = () => {
      if (video.currentTime > reached.current + JUMP_SECONDS) video.currentTime = reached.current;
    };
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('seeking', onSeeking);
    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('seeking', onSeeking);
    };
  }, [videoRef, allowSeek]);

  const clamp = useCallback(
    (seconds: number) => (allowSeek ? seconds : Math.min(seconds, reached.current)),
    [allowSeek],
  );
  return {clamp};
}
