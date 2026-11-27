import {Badge} from '@astryxdesign/core/Badge';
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

/** Learning status as a single icon, named for screen readers. */
export function StatusIcon({status}: StatusBadgeProps) {
  const {icon, iconClassName} = LEARNING_STATUS_STYLES[status];
  return (
    <AppIcon
      icon={icon}
      size="sm"
      className={iconClassName}
      label={content.common.learningStatus[status]}
    />
  );
}
