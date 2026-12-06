import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Slider} from '@astryxdesign/core/Slider';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {
  FastForward,
  Lock,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Rewind,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {formatDuration} from '@/lib/format/number';
import {AppIcon} from '@/shared/components';
import type {VideoControllerState} from '../hooks/useVideoController';

/** Seconds a skip button moves the playhead. */
export const SKIP_SECONDS = 10;

export interface VideoControlsProps {
  /** Fades out (and stops catching clicks) while a playing video is left alone. */
  isVisible: boolean;
  state: VideoControllerState;
  /** A required video: forward skipping is off. */
  isSeekLocked: boolean;
  /** false where the browser allows full screen for video elements only (iPhone Safari). */
  canFullscreen: boolean;
  isFullscreen: boolean;
  onToggle: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (seconds: number) => void;
  onVolume: (volume: number) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

/**
 * The player's own control bar, laid over the bottom of the video: play, skip, seek bar, time,
 * volume, full screen.
 */
export function VideoControls({
  isVisible,
  state,
  isSeekLocked,
  canFullscreen,
  isFullscreen,
  onToggle,
  onSeek,
  onSkip,
  onVolume,
  onToggleMute,
  onToggleFullscreen,
}: VideoControlsProps) {
  const copy = content.learner.lesson.player.controls;
  const {isPlaying, isEnded, currentTime, duration, volume, isMuted} = state;

  return (
    <HStack
      role="group"
      aria-label={copy.label}
      gap={1}
      vAlign="center"
      paddingInline={2}
      paddingBlock={1}
      className={cn(
        'absolute inset-x-0 bottom-0 bg-surface transition-opacity duration-300 ease-in-out motion-reduce:transition-none',
        // Keyboard focus inside keeps the bar up even when it is otherwise hidden.
        isVisible
          ? 'opacity-100'
          : 'pointer-events-none opacity-0 focus-within:pointer-events-auto focus-within:opacity-100',
      )}
    >
      <IconButton
        variant="ghost"
        label={isEnded ? copy.replay : isPlaying ? copy.pause : copy.play}
        tooltip={isEnded ? copy.replay : isPlaying ? copy.pause : copy.play}
        icon={<AppIcon icon={isEnded ? RotateCcw : isPlaying ? Pause : Play} />}
        onClick={onToggle}
      />
      <IconButton
        variant="ghost"
        label={copy.back}
        tooltip={copy.back}
        icon={<AppIcon icon={Rewind} />}
        onClick={() => onSkip(-SKIP_SECONDS)}
      />
      <IconButton
        variant="ghost"
        label={isSeekLocked ? copy.forwardLocked : copy.forward}
        tooltip={isSeekLocked ? copy.forwardLocked : copy.forward}
        icon={<AppIcon icon={isSeekLocked ? Lock : FastForward} />}
        isDisabled={isSeekLocked}
        onClick={() => onSkip(SKIP_SECONDS)}
      />
      <Text type="supporting" className="shrink-0 tabular-nums">
        {copy.time(formatDuration(currentTime), formatDuration(duration))}
      </Text>
      <StackItem size="fill" className="min-w-24 px-2">
        <Slider
          label={copy.seek}
          isLabelHidden
          value={Math.min(currentTime, duration || 1)}
          min={0}
          max={duration || 1}
          step={1}
          valueDisplay="tooltip"
          formatValue={formatDuration}
          isDisabled={duration === 0}
          onChange={(value: number) => onSeek(value)}
        />
      </StackItem>
      <IconButton
        variant="ghost"
        label={isMuted ? copy.unmute : copy.mute}
        tooltip={isMuted ? copy.unmute : copy.mute}
        icon={<AppIcon icon={isMuted ? VolumeX : Volume2} />}
        onClick={onToggleMute}
      />
      <StackItem className="hidden w-20 shrink-0 sm:block">
        <Slider
          label={copy.volume}
          isLabelHidden
          value={isMuted ? 0 : volume}
          min={0}
          max={1}
          step={0.05}
          valueDisplay="none"
          onChange={(value: number) => onVolume(value)}
        />
      </StackItem>
      {canFullscreen && (
        <IconButton
          variant="ghost"
          label={isFullscreen ? copy.exitFullscreen : copy.fullscreen}
          tooltip={isFullscreen ? copy.exitFullscreen : copy.fullscreen}
          icon={<AppIcon icon={isFullscreen ? Minimize : Maximize} />}
          onClick={onToggleFullscreen}
        />
      )}
    </HStack>
  );
}
