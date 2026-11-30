import type {BadgeProps} from '@astryxdesign/core/Badge';
import {CircleCheck, Clock, Lock, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {STAFF_MODULES, type StaffStatus} from '../model/types';
import {STAFF_MODULE_CONFIG} from './staffModules';

const copy = content.staff;

/** Account status → badge look (icon + text, never color alone). */
export const STAFF_STATUS_STYLES: Record<
  StaffStatus,
  {icon: LucideIcon; badge: BadgeProps['variant']; label: string}
> = {
  active: {icon: CircleCheck, badge: 'success', label: copy.status.active},
  pending: {icon: Clock, badge: 'brand', label: copy.status.pending},
  locked: {icon: Lock, badge: 'error', label: copy.status.locked},
};

export const ALL = 'all';

export const STAFF_STATUSES: readonly StaffStatus[] = ['active', 'pending', 'locked'];

export const STATUS_FILTER_OPTIONS = [
  {value: ALL, label: copy.allStatuses},
  ...STAFF_STATUSES.map(status => ({value: status, label: copy.status[status]})),
];

export const MODULE_FILTER_OPTIONS = [
  {value: ALL, label: copy.allModules},
  ...STAFF_MODULES.map(module => ({value: module, label: STAFF_MODULE_CONFIG[module].label})),
];
