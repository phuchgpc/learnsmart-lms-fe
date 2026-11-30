import {Button} from '@astryxdesign/core/Button';
import {ArrowLeft} from 'lucide-react';
import {AppIcon} from './AppIcon';

export interface BackLinkProps {
  href: string;
  label: string;
}

/** "← Back to the list" above a detail page's heading. */
export function BackLink({href, label}: BackLinkProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      href={href}
      label={label}
      icon={<AppIcon icon={ArrowLeft} />}
    />
  );
}
