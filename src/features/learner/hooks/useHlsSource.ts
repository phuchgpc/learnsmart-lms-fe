import {useCallback, useEffect, useState, type RefObject} from 'react';

export type HlsFailure = 'network' | 'media' | 'unsupported';

/** Fatal errors hls.js may recover from before giving up. */
const MAX_RECOVERIES = 2;

/**
 * Plays an HLS stream (adaptive bitrate) in a <video>. Browsers with native HLS (Safari, iOS)
 * get the playlist directly; others load hls.js on demand (a separate chunk, only on video
 * lessons). `retry()` starts again after a failure.
 */
export function useHlsSource(videoRef: RefObject<HTMLVideoElement | null>, src: string | null) {
  const [run, setRun] = useState(0);
  // The failure belongs to one source and run, so a new source or a retry clears it.
  const [failure, setFailure] = useState<{key: string; kind: HlsFailure} | null>(null);
  const key = `${src}#${run}`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      const onError = () => setFailure({key, kind: 'network'});
      video.addEventListener('error', onError);
      return () => {
        video.removeEventListener('error', onError);
        video.removeAttribute('src');
        video.load();
      };
    }

    let isCancelled = false;
    let destroy = () => {};
    import('hls.js/light')
      .then(({default: Hls}) => {
        if (isCancelled) return;
        if (!Hls.isSupported()) {
          setFailure({key, kind: 'unsupported'});
          return;
        }
        const hls = new Hls({capLevelToPlayerSize: true});
        let recoveries = 0;
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (recoveries < MAX_RECOVERIES && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            recoveries++;
            hls.startLoad();
          } else if (recoveries < MAX_RECOVERIES && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            recoveries++;
            hls.recoverMediaError();
          } else {
            setFailure({
              key,
              kind: data.type === Hls.ErrorTypes.MEDIA_ERROR ? 'media' : 'network',
            });
            hls.destroy();
          }
        });
        hls.loadSource(src);
        hls.attachMedia(video);
        destroy = () => hls.destroy();
      })
      .catch(() => {
        if (!isCancelled) setFailure({key, kind: 'network'});
      });

    return () => {
      isCancelled = true;
      destroy();
    };
  }, [videoRef, src, key]);

  const retry = useCallback(() => setRun(value => value + 1), []);
  return {failure: failure?.key === key ? failure.kind : null, retry};
}
