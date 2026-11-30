import {useRef} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {CircleAlert} from 'lucide-react';
import {content} from '@/content/vi';
import {PlayerLoading, PlayerMessage} from '@/features/learner/components/LessonPlayer';
import {useHlsSource} from '@/features/learner/hooks/useHlsSource';
import {cn} from '@/lib/cn';
import type {VideoPreview} from '../model/types';

const copy = content.catalog.resources.detail;

export interface VideoPreviewPlayerProps {
  /** Null while the signed stream loads. */
  preview: VideoPreview | null;
  /** The stream could not be fetched. */
  hasError: boolean;
  onRetry: () => void;
  /** Accessible name of the video. */
  label: string;
}

/** A 16:9 player for admins to watch a video before using it. No progress is recorded. */
export function VideoPreviewPlayer({preview, hasError, onRetry, label}: VideoPreviewPlayerProps) {
  return (
    <Center className="aspect-video w-full overflow-hidden rounded-lg bg-black text-white">
      {hasError ? (
        <PlayerMessage icon={CircleAlert} title={copy.previewError} onRetry={onRetry} />
      ) : preview ? (
        <HlsPreview src={preview.playlist_url} poster={preview.poster_url} label={label} />
      ) : (
        <PlayerLoading />
      )}
    </Center>
  );
}

function HlsPreview({src, poster, label}: {src: string; poster: string | null; label: string}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const {failure, retry} = useHlsSource(videoRef, src);
  return (
    <>
      {/* Native controls; captions come with the HLS playlist once the backend has them. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={poster ?? undefined}
        aria-label={label}
        className={cn('size-full bg-black', failure && 'hidden')}
      />
      {failure && (
        <PlayerMessage
          icon={CircleAlert}
          title={copy.previewError}
          onRetry={failure === 'unsupported' ? undefined : retry}
        />
      )}
    </>
  );
}
