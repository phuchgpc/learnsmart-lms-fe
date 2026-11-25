import {Button} from '@astryxdesign/core/Button';
import {ShieldX} from 'lucide-react';
import {content} from '@/content/vi';
import {StateMessage} from '@/shared/components/StateMessage';

export interface ForbiddenPageProps {
  homeHref: string;
}

export function ForbiddenPage({homeHref}: ForbiddenPageProps) {
  const copy = content.errors.forbidden;
  return (
    <StateMessage
      icon={ShieldX}
      headingLevel={1}
      title={copy.title}
      description={copy.description}
      actions={<Button label={content.common.actions.goHome} variant="primary" href={homeHref} />}
    />
  );
}
