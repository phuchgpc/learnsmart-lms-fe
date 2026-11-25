import {Badge, type BadgeProps} from '@astryxdesign/core/Badge';
import {Circle, CircleCheck, CircleDot, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import type {LearningStatus} from '@/shared/model/learningStatus';
import {AppIcon} from './AppIcon';

interface StatusStyle {
  icon: LucideIcon;
  variant: BadgeProps['variant'];
}

/**
 * Status → look. Always icon + text, never color alone.
 * `brand` is the LearnSmart theme's LS-orange Badge variant.
 */
const STATUS_STYLES: Record<LearningStatus, StatusStyle> = {
  not_started: {icon: Circle, variant: 'neutral'},
  in_progress: {icon: CircleDot, variant: 'brand'},
  completed: {icon: CircleCheck, variant: 'success'},
};

export interface StatusBadgeProps {
  status: LearningStatus;
}

export function StatusBadge({status}: StatusBadgeProps) {
  const {icon, variant} = STATUS_STYLES[status];
  return (
    <Badge
      variant={variant}
      icon={<AppIcon icon={icon} size="xsm" />}
      label={content.common.learningStatus[status]}
    />
  );
}
