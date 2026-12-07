import {useCallback, useEffect, useState, type RefObject} from 'react';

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
 * element's events, and the actions the controls call.
 */
export function useVideoController(videoRef: RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<VideoControllerState>(INITIAL);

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
    const events = [
      'loadedmetadata',
      'durationchange',
      'play',
      'pause',
      'ended',
      'volumechange',
      'timeupdate',
      'seeked',
    ];
    events.forEach(name => video.addEventListener(name, sync));
    sync();
    return () => events.forEach(name => video.removeEventListener(name, sync));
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
      const end = Number.isFinite(video.duration) ? video.duration : Infinity;
      video.currentTime = Math.min(Math.max(0, seconds), end);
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
