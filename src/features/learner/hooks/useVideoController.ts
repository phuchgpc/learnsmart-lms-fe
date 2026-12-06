import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';
import {advanceReach, clampSeek, isForbiddenJump} from '../model/seek';

export interface VideoControllerState {
  isPlaying: boolean;
  isEnded: boolean;
  currentTime: number;
  /** 0 until the metadata has loaded. */
  duration: number;
  /** 0–1. */
  volume: number;
  isMuted: boolean;
}

export interface VideoControllerOptions {
  /** A required video: the learner cannot skip ahead of the furthest point reached. */
  isSeekLocked: boolean;
  /** Furthest second reached so far (the player starts there when resuming). */
  reach: number;
}

const INITIAL: VideoControllerState = {
  isPlaying: false,
  isEnded: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  isMuted: false,
};

/**
 * Our own player controls over a <video> without native controls: state read from the
 * element's events, and the actions the controls call. In a required video it also holds the
 * playhead at the furthest point reached — a jump forward (the seek bar, the keys, or
 * `currentTime` set from the console) is undone. This is a courtesy to honest learners; the
 * backend caps the reported position of a required video, which is what counts.
 */
export function useVideoController(
  videoRef: RefObject<HTMLVideoElement | null>,
  {isSeekLocked, reach}: VideoControllerOptions,
) {
  const [state, setState] = useState<VideoControllerState>(INITIAL);
  const reachRef = useRef(reach);
  const isLockedRef = useRef(isSeekLocked);
  useEffect(() => {
    isLockedRef.current = isSeekLocked;
  }, [isSeekLocked]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const sync = () =>
      setState({
        isPlaying: !video.paused && !video.ended,
        isEnded: video.ended,
        currentTime: video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        volume: video.volume,
        isMuted: video.muted || video.volume === 0,
      });
    const onTimeUpdate = () => {
      if (!video.seeking) reachRef.current = advanceReach(reachRef.current, video.currentTime);
      sync();
    };
    const onSeeking = () => {
      if (isLockedRef.current && isForbiddenJump(video.currentTime, reachRef.current)) {
        video.currentTime = reachRef.current;
      }
    };

    const events = ['loadedmetadata', 'durationchange', 'play', 'pause', 'ended', 'volumechange'];
    events.forEach(name => video.addEventListener(name, sync));
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('seeking', onSeeking);
    video.addEventListener('seeked', sync);
    sync();
    return () => {
      events.forEach(name => video.removeEventListener(name, sync));
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('seeking', onSeeking);
      video.removeEventListener('seeked', sync);
    };
  }, [videoRef]);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) void video.play().catch(() => undefined);
    else video.pause();
  }, [videoRef]);

  const seekTo = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      video.currentTime = clampSeek(seconds, {
        duration: video.duration,
        reach: reachRef.current,
        isLocked: isLockedRef.current,
      });
    },
    [videoRef],
  );

  const skip = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (video) seekTo(video.currentTime + seconds);
    },
    [videoRef, seekTo],
  );

  const setVolume = useCallback(
    (volume: number) => {
      const video = videoRef.current;
      if (!video) return;
      video.volume = Math.min(1, Math.max(0, volume));
      video.muted = video.volume === 0;
    },
    [videoRef],
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) video.volume = 0.5;
    } else {
      video.muted = true;
    }
  }, [videoRef]);

  return {state, toggle, seekTo, skip, setVolume, toggleMute};
}
