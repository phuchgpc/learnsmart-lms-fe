import {useCallback, useEffect, useState, type RefObject} from 'react';
import {env} from '@/config/env';
import {tokenStore} from '@/lib/auth/tokenStore';

export type HlsFailure = 'network' | 'media' | 'unsupported';

/** Fatal errors hls.js may recover from before giving up. */
const MAX_RECOVERIES = 2;

/**
 * The backend gives the playlist as an API path without a host (doc §7.4); the mock serves a
 * static file and gives its path as is.
 */
export function resolvePlaylistUrl(playlistUrl: string, groupId?: string): string {
  const url = playlistUrl.startsWith('/api/') ? `${env.apiUrl}${playlistUrl}` : playlistUrl;
  if (!groupId || !playlistUrl.startsWith('/api/')) return url;
  // The lock check of a sequential group needs to know which group's rules apply.
  return `${url}${url.includes('?') ? '&' : '?'}group=${encodeURIComponent(groupId)}`;
}

/**
 * Plays an HLS stream (adaptive bitrate) in a <video> with hls.js, loaded on demand (a separate
 * chunk, only on video lessons). The master and rendition playlists need the Bearer token, which
 * a native player cannot send, so hls.js is used on Safari too (it needs Managed Media Source,
 * iOS 17.1+); the native player is only a last resort. Segments are presigned R2 URLs and must
 * NOT get the Authorization header (doc §7.4). `retry()` starts again after a failure.
 */
export function useHlsSource(videoRef: RefObject<HTMLVideoElement | null>, src: string | null) {
  const [run, setRun] = useState(0);
  // The failure belongs to one source and run, so a new source or a retry clears it.
  const [failure, setFailure] = useState<{key: string; kind: HlsFailure} | null>(null);
  const key = `${src}#${run}`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    const playNatively = () => {
      video.src = src;
      const onError = () => setFailure({key, kind: 'network'});
      video.addEventListener('error', onError);
      return () => {
        video.removeEventListener('error', onError);
        video.removeAttribute('src');
        video.load();
      };
    };

    let isCancelled = false;
    let destroy = () => {};
    const apiPrefix = `${env.apiUrl}/`;
    import('hls.js/light')
      .then(({default: Hls}) => {
        if (isCancelled) return;
        if (!Hls.isSupported()) {
          if (video.canPlayType('application/vnd.apple.mpegurl')) {
            destroy = playNatively();
          } else {
            setFailure({key, kind: 'unsupported'});
          }
          return;
        }
        const hls = new Hls({
          capLevelToPlayerSize: true,
          xhrSetup: (xhr, url) => {
            const token = tokenStore.getAccess();
            if (token && url.startsWith(apiPrefix)) {
              xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            }
          },
        });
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
