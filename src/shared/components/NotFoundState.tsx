import {Button} from '@astryxdesign/core/Button';
import {FileQuestion} from 'lucide-react';
import {content} from '@/content/vi';
import {StateMessage} from './StateMessage';

export interface NotFoundStateProps {
  title: string;
  description: string;
  backHref: string;
  backLabel?: string;
  /** 1 on a page of its own; 2 inside a page that already has its h1. */
  headingLevel?: 1 | 2;
}

/** A resource that does not exist or is not visible to the user (API 404). */
export function NotFoundState({
  title,
  description,
  backHref,
  backLabel,
  headingLevel = 1,
}: NotFoundStateProps) {
  return (
    <StateMessage
      icon={FileQuestion}
      headingLevel={headingLevel}
      title={title}
      description={description}
      actions={
        <Button
          variant="primary"
          href={backHref}
          label={backLabel ?? content.common.actions.goHome}
        />
      }
    />
  );
}
