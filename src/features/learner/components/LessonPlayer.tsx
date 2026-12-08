import type {ReactNode, Ref} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Center} from '@astryxdesign/core/Center';
import {Spinner} from '@astryxdesign/core/Spinner';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {LucideIcon} from 'lucide-react';
import {RotateCcw} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

export interface PlayerFrameProps {
  /** Video element, SCORM iframe or a PlayerMessage; it fills the box. */
  children: ReactNode;
  /** Full-screen target (see useFullscreen). */
  ref?: Ref<HTMLDivElement>;
}

/** Widest the player gets; on larger screens it is centred. */
const MAX_WIDTH = 1920;

/**
 * The lesson player box, on black: 16:9 at full width on phones; from 768px it fills
 * LearningLayout's whole stage (`media-fill`, up to 1920px wide), so there is no gap on either
 * side. The content fills the box: a SCORM package lays itself out in it, a video keeps its own
 * ratio (`object-contain`). It is also the full-screen target — there it fills the screen.
 */
export function PlayerFrame({children, ref}: PlayerFrameProps) {
  return (
    <Center
      ref={ref}
      role="region"
      aria-label={content.learner.lesson.playerLabel}
      maxWidth={MAX_WIDTH}
      className="aspect-video w-full overflow-hidden bg-black text-white md:aspect-auto md:media-fill"
    >
      <Center className="size-full">{children}</Center>
    </Center>
  );
}

export interface PlayerMessageProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Shows a "Thử lại" button. */
  onRetry?: () => void;
}

/** A state shown inside the player box (processing, failed, not available yet…). */
export function PlayerMessage({icon, title, description, onRetry}: PlayerMessageProps) {
  return (
    <VStack gap={3} hAlign="center" padding={6} maxWidth={480} role="status">
      {icon && <AppIcon icon={icon} size="lg" className="text-brand-bright" />}
      <Text type="large" weight="semibold" color="inherit" justify="center">
        {title}
      </Text>
      {description && (
        <Text color="inherit" justify="center" className="text-white/75">
          {description}
        </Text>
      )}
      {onRetry && (
        <Button
          variant="secondary"
          label={content.learner.lesson.player.retry}
          icon={<AppIcon icon={RotateCcw} />}
          onClick={onRetry}
        />
      )}
    </VStack>
  );
}

/** Loading state inside the player box. */
export function PlayerLoading() {
  const label = content.learner.lesson.player.loading;
  return <Spinner size="xl" shade="onMedia" label={label} aria-label={label} />;
}
