import type {BadgeProps} from '@astryxdesign/core/Badge';
import {CircleCheck, Clock, Lock, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import type {LearnerOrdering, LearnerStatus} from '../model/types';

const copy = content.admin.learners;

/** Account status in a group → badge look (icon + text). */
export const LEARNER_STATUS_STYLES: Record<
  LearnerStatus,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  active: {icon: CircleCheck, badge: 'success', label: copy.status.active},
  pending: {icon: Clock, badge: 'brand', label: copy.status.pending},
  blocked: {icon: Lock, badge: 'error', label: copy.status.blocked},
};

export const ALL = 'all';

export const STATUS_FILTER_OPTIONS = [
  {value: ALL, label: copy.allStatuses},
  ...(['active', 'pending', 'blocked'] as const).map(status => ({
    value: status,
    label: copy.status[status],
  })),
];

export const ORDERING_OPTIONS: {value: LearnerOrdering; label: string}[] = (
  Object.keys(copy.ordering) as LearnerOrdering[]
).map(value => ({value, label: copy.ordering[value]}));
