import {Center} from '@astryxdesign/core/Center';
import {Spinner} from '@astryxdesign/core/Spinner';
import {content} from '@/content/vi';

export interface LoadingStateProps {
  label?: string;
  /** Fill the whole viewport (app boot, lazy route). */
  isFullPage?: boolean;
}

export function LoadingState({
  label = content.common.states.loading,
  isFullPage,
}: LoadingStateProps) {
  return (
    <Center height={isFullPage ? '100dvh' : '100%'} minHeight={160} padding={6}>
      <Spinner size="lg" label={label} aria-label={label} />
    </Center>
  );
}
