import {useRef} from 'react';
import {Clapperboard, CircleAlert, Hourglass, WifiOff} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {useHlsSource, type HlsFailure} from '../hooks/useHlsSource';
import {useVideoProgress} from '../hooks/useVideoProgress';
import type {LessonDetail, LessonVideo} from '../model/types';
import {PlayerMessage} from './LessonPlayer';

const FAILURE_COPY = {
  network: {icon: WifiOff, copy: content.learner.lesson.player.videoError},
  media: {icon: CircleAlert, copy: content.learner.lesson.player.videoError},
  unsupported: {icon: Clapperboard, copy: content.learner.lesson.player.videoUnsupported},
} satisfies Record<HlsFailure, unknown>;

export interface VideoLessonPlayerProps {
  lesson: LessonDetail & {video: LessonVideo};
}

/** Video lesson (fills the player box): HLS stream with native controls, plus tracking. */
export function VideoLessonPlayer({lesson}: VideoLessonPlayerProps) {
  const copy = content.learner.lesson.player;
  const {video} = lesson;

  if (video.state === 'processing') {
    return <PlayerMessage icon={Hourglass} {...copy.videoProcessing} />;
  }
  if (video.state === 'failed' || !video.playlist_url) {
    return <PlayerMessage icon={CircleAlert} {...copy.videoFailed} />;
  }
  return (
    <HlsVideo
      lessonId={lesson.id}
      title={lesson.title}
      src={video.playlist_url}
      poster={video.poster_url}
      resumeAt={video.position_seconds}
    />
  );
}

interface HlsVideoProps {
  lessonId: string;
  title: string;
  src: string;
  poster: string | null;
  resumeAt: number;
}

function HlsVideo({lessonId, title, src, poster, resumeAt}: HlsVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const {failure, retry} = useHlsSource(videoRef, src);
  useVideoProgress(videoRef, {lessonId, resumeAt});

  const failed = failure && FAILURE_COPY[failure];
  // The <video> stays mounted on failure (hidden): tracking listens to this one element.
  return (
    <>
      {/* Native controls: keyboard, picture-in-picture and full screen for free. Captions
          arrive as subtitle renditions in the HLS playlist once the backend provides them. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={poster ?? undefined}
        aria-label={content.learner.lesson.player.videoLabel(title)}
        className={cn('size-full bg-black', failed && 'hidden')}
      />
      {failed && (
        <PlayerMessage
          icon={failed.icon}
          {...failed.copy}
          onRetry={failure === 'unsupported' ? undefined : retry}
        />
      )}
    </>
  );
}
