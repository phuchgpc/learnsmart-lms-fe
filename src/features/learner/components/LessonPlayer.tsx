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
  /** Video element, SCORM iframe or a PlayerMessage; it fills the 16:9 box. */
  children: ReactNode;
  /** Full-screen target (see useFullscreen). */
  ref?: Ref<HTMLDivElement>;
}

/**
 * The lesson player box, always 16:9: full width on phones; from 768px the largest box that
 * fits LearningLayout's stage (`media-fit`). It is also the full-screen target — there it
 * fills the screen and the content keeps 16:9 on black (its own `media-stage` + `media-fit`).
 */
export function PlayerFrame({children, ref}: PlayerFrameProps) {
  return (
    <Center
      ref={ref}
      role="region"
      aria-label={content.learner.lesson.playerLabel}
      className="media-stage aspect-video w-full overflow-hidden rounded-xl bg-black text-white md:media-fit"
    >
      <Center className="media-fit">{children}</Center>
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
      {icon && <AppIcon icon={icon} size="lg" className="text-ls-orange" />}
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
