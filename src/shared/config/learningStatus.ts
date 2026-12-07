import type {BadgeProps} from '@astryxdesign/core/Badge';
import {Circle, CircleCheck, CircleDot, type LucideIcon} from 'lucide-react';
import type {LearningStatus} from '@/shared/model/learningStatus';

/**
 * How each learning status looks — always icon + text, never color alone.
 * In progress is the solid brand-colored badge (white text on LS-orange); its icon form uses the strong tone
 * (≥4.5:1 on white).
 */
export const LEARNING_STATUS_STYLES: Record<
  LearningStatus,
  {icon: LucideIcon; badge: BadgeProps['variant']; iconClassName: string}
> = {
  not_started: {icon: Circle, badge: 'neutral', iconClassName: 'text-secondary'},
  in_progress: {icon: CircleDot, badge: 'brand', iconClassName: 'text-brand-strong'},
  completed: {icon: CircleCheck, badge: 'success', iconClassName: 'text-success'},
};
