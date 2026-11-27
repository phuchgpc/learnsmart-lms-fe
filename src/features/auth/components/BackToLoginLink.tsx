import {Button} from '@astryxdesign/core/Button';
import {ArrowLeft} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components/AppIcon';

export function BackToLoginLink() {
  return (
    <Button
      variant="ghost"
      href={paths.login}
      label={content.auth.backToLogin}
      icon={<AppIcon icon={ArrowLeft} />}
    />
  );
}
