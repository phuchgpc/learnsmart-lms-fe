import {Button} from '@astryxdesign/core/Button';
import {CircleAlert, WifiOff} from 'lucide-react';
import {content} from '@/content/vi';
import {isApiError, NetworkError} from '@/lib/api/errors';
import {StateMessage} from './StateMessage';

export interface ErrorStateProps {
  error?: unknown;
  onRetry?: () => void;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** Error message for a failed query/section. Uses the server's Vietnamese message when present. */
export function ErrorState({error, onRetry, headingLevel}: ErrorStateProps) {
  const isNetwork = error instanceof NetworkError;
  const copy = isNetwork ? content.errors.network : content.errors.generic;
  const description = isApiError(error) ? error.message : copy.description;

  return (
    <StateMessage
      icon={isNetwork ? WifiOff : CircleAlert}
      title={copy.title}
      description={description}
      headingLevel={headingLevel}
      actions={
        onRetry && (
          <Button label={content.common.actions.retry} variant="primary" onClick={onRetry} />
        )
      }
    />
  );
}
