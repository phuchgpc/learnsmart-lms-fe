import {useRef} from 'react';
import {Clapperboard, CircleAlert, Hourglass, WifiOff} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {resolvePlaylistUrl, useHlsSource, type HlsFailure} from '../hooks/useHlsSource';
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

  // The backend has no "failed" state: a video that is not ready is still being processed.
  if (!video.ready) {
    return <PlayerMessage icon={Hourglass} {...copy.videoProcessing} />;
  }
  return (
    <HlsVideo
      lessonId={lesson.id}
      groupId={lesson.group_id}
      title={lesson.title}
      src={resolvePlaylistUrl(video.playlist_url, lesson.group_id)}
      resumeAt={video.resume_position_seconds}
    />
  );
}

interface HlsVideoProps {
  lessonId: string;
  groupId: string;
  title: string;
  src: string;
  resumeAt: number;
}

function HlsVideo({lessonId, groupId, title, src, resumeAt}: HlsVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const {failure, retry} = useHlsSource(videoRef, src);
  useVideoProgress(videoRef, {lessonId, groupId, resumeAt});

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
