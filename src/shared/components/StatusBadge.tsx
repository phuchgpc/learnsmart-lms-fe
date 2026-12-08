import {Badge} from '@astryxdesign/core/Badge';
import {Center} from '@astryxdesign/core/Center';
import {Check} from 'lucide-react';
import {content} from '@/content/vi';
import {LEARNING_STATUS_STYLES} from '@/shared/config/learningStatus';
import type {LearningStatus} from '@/shared/model/learningStatus';
import {AppIcon} from './AppIcon';

export interface StatusBadgeProps {
  status: LearningStatus;
}

/** Learning status as a badge (icon + label). */
export function StatusBadge({status}: StatusBadgeProps) {
  const {icon, badge} = LEARNING_STATUS_STYLES[status];
  return (
    <Badge
      variant={badge}
      icon={<AppIcon icon={icon} size="xsm" />}
      label={content.common.learningStatus[status]}
    />
  );
}

/**
 * Learning status as a single icon, named for screen readers, in a 24px box. Completed is a
 * filled green disc with a white check (the box's full size), so it stands apart from the
 * outlined "in progress" ring; the other statuses are 16px outline icons centred in the box.
 */
export function StatusIcon({status}: StatusBadgeProps) {
  const label = content.common.learningStatus[status];
  if (status === 'completed') {
    return (
      <Center className="size-6 shrink-0 rounded-full bg-success text-on-success">
        <AppIcon icon={Check} size="sm" label={label} />
      </Center>
    );
  }
  const {icon, iconClassName} = LEARNING_STATUS_STYLES[status];
  return (
    <Center className="size-6 shrink-0">
      <AppIcon icon={icon} size="sm" className={iconClassName} label={label} />
    </Center>
  );
}
