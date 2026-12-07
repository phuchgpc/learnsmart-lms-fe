import {Badge} from '@astryxdesign/core/Badge';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {Clock} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

export interface CourseDurationBadgeProps {
  minutes: number;
}

/** A course's estimated time ("45 phút"), with a clock; screen readers hear what it is. */
export function CourseDurationBadge({minutes}: CourseDurationBadgeProps) {
  const copy = content.learner.course;
  return (
    <Badge
      variant="neutral-soft"
      icon={<AppIcon icon={Clock} size="xsm" />}
      label={
        <>
          <VisuallyHidden>{`${copy.estimatedLabel} `}</VisuallyHidden>
          {copy.estimatedTime(minutes)}
        </>
      }
    />
  );
}
