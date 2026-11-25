import {Button} from '@astryxdesign/core/Button';
import {FileQuestion} from 'lucide-react';
import {content} from '@/content/vi';
import {StateMessage} from '@/shared/components/StateMessage';
import {paths} from '../router/paths';

export default function NotFoundPage() {
  const copy = content.errors.notFound;
  return (
    <StateMessage
      icon={FileQuestion}
      headingLevel={1}
      title={copy.title}
      description={copy.description}
      actions={<Button label={content.common.actions.goHome} variant="primary" href={paths.home} />}
    />
  );
}
