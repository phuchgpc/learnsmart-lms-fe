import {Badge} from '@astryxdesign/core/Badge';
import {ListOrdered} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

/** "Học theo thứ tự": the group takes the course in order (icon + text, never color alone). */
export function CourseSequentialBadge() {
  return (
    <Badge
      variant="neutral-soft"
      icon={<AppIcon icon={ListOrdered} size="xsm" />}
      label={content.learner.course.sequential}
    />
  );
}
