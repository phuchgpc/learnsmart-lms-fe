import type {BadgeProps} from '@astryxdesign/core/Badge';
import {CircleCheck, PencilLine, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {COURSE_STATUSES, type CourseStatus} from '../model/types';

const copy = content.catalog;

/** Course status → badge look (icon + text, never color alone). */
export const COURSE_STATUS_STYLES: Record<
  CourseStatus,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  draft: {icon: PencilLine, badge: 'neutral', label: copy.status.draft},
  published: {icon: CircleCheck, badge: 'success', label: copy.status.published},
};

export const ALL = 'all';

export const COURSE_STATUS_FILTER_OPTIONS = [
  {value: ALL, label: copy.allStatuses},
  ...COURSE_STATUSES.map(status => ({value: status, label: copy.status[status]})),
];
