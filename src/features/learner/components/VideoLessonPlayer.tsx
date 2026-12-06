import {useEffect, useRef, useState, type KeyboardEvent} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {Clapperboard, CircleAlert, Hourglass, Play, WifiOff} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {AppIcon} from '@/shared/components';
import {useFullscreen} from '@/shared/hooks/useFullscreen';
import {useIdleControls} from '../hooks/useIdleControls';
import {useVideoController} from '../hooks/useVideoController';
import {resolvePlaylistUrl, useHlsSource, type HlsFailure} from '../hooks/useHlsSource';
import {useVideoProgress} from '../hooks/useVideoProgress';
import type {LessonDetail, LessonVideo} from '../model/types';
import {PlayerMessage} from './LessonPlayer';
import {VideoControls} from './VideoControls';

const FAILURE_COPY = {
  network: {icon: WifiOff, copy: content.learner.lesson.player.videoError},
  media: {icon: CircleAlert, copy: content.learner.lesson.player.videoError},
  unsupported: {icon: Clapperboard, copy: content.learner.lesson.player.videoUnsupported},
} satisfies Record<HlsFailure, unknown>;

export interface VideoLessonPlayerProps {
  lesson: LessonDetail & {video: LessonVideo};
}

/**
 * Video lesson (fills the player box): an HLS stream played in a <video> without the browser's
 * controls, driven by our own control bar (VideoControls), plus progress tracking. A required
 * lesson cannot be skipped through.
 */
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
      title={lesson.title}
      src={resolvePlaylistUrl(video.playlist_url)}
      resumeAt={video.resume_position_seconds}
      isRequired={lesson.is_required === true}
      reach={Math.max(video.resume_position_seconds, video.max_position_seconds ?? 0)}
    />
  );
}

interface HlsVideoProps {
  lessonId: string;
  title: string;
  src: string;
  resumeAt: number;
  isRequired: boolean;
  reach: number;
}

/** Seconds the arrow keys move the playhead. */
const KEY_SEEK_SECONDS = 5;

function HlsVideo({lessonId, title, src, resumeAt, isRequired, reach}: HlsVideoProps) {
  const copy = content.learner.lesson.player;
  const videoRef = useRef<HTMLVideoElement>(null);
  const {failure, retry} = useHlsSource(videoRef, src);
  useVideoProgress(videoRef, {lessonId, resumeAt});
  const controller = useVideoController(videoRef, {isSeekLocked: isRequired, reach});
  const fullscreen = useFullscreen<HTMLDivElement>();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const {ref: stageRef} = fullscreen;
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [stageRef]);

  const failed = failure && FAILURE_COPY[failure];
  const {state, toggle, seekTo, skip, setVolume, toggleMute} = controller;
  const areControlsShown = useIdleControls(stageRef, state.isPlaying);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const actions: Record<string, () => void> = {
      k: toggle,
      m: toggleMute,
      f: fullscreen.toggle,
      ArrowLeft: () => skip(-KEY_SEEK_SECONDS),
      ArrowRight: () => skip(KEY_SEEK_SECONDS),
    };
    const action = actions[event.key];
    if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    action();
  };

  // The <video> stays mounted on failure (hidden): tracking listens to this one element.
  return (
    <>
      <Center ref={stageRef} className={cn('relative size-full bg-black', failed && 'hidden')}>
        {/* No native controls (VideoControls is the player's UI), no download / remote
            playback / picture-in-picture buttons and no context menu. This does not hide the
            stream from someone who looks at the network traffic — see docs. Captions arrive
            as subtitle renditions in the HLS playlist once the backend provides them. */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={videoRef}
          playsInline
          preload="metadata"
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          onContextMenu={event => event.preventDefault()}
          aria-label={copy.videoLabel(title)}
          className="size-full bg-black object-contain"
        />
        <button
          type="button"
          aria-label={copy.controls.surface}
          onClick={toggle}
          onDoubleClick={fullscreen.isSupported ? fullscreen.toggle : undefined}
          onKeyDown={onKeyDown}
          className={cn(
            'absolute inset-0 flex cursor-pointer items-center justify-center',
            !areControlsShown && 'cursor-none',
          )}
        >
          {!state.isPlaying && (
            <AppIcon
              icon={Play}
              size="lg"
              className="size-14 rounded-full bg-black/60 p-3 text-white"
            />
          )}
        </button>
        <VideoControls
          isVisible={areControlsShown}
          state={state}
          isSeekLocked={isRequired}
          canFullscreen={fullscreen.isSupported}
          isFullscreen={isFullscreen}
          onToggle={toggle}
          onSeek={seekTo}
          onSkip={skip}
          onVolume={setVolume}
          onToggleMute={toggleMute}
          onToggleFullscreen={fullscreen.toggle}
        />
      </Center>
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
