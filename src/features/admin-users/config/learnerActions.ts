import {
  Ban,
  LockOpen,
  Mail,
  PencilLine,
  UserCheck,
  UserMinus,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import type {GroupLearner} from '../model/types';

export type LearnerAction =
  'edit' | 'resend' | 'makeStaff' | 'removeStaff' | 'block' | 'unblock' | 'remove';

interface ActionConfig {
  label: string;
  icon: LucideIcon;
  isDestructive?: boolean;
  /** Shown for this row? (backend rules, integration doc §8.2) */
  isAvailable: (learner: GroupLearner) => boolean;
}

const copy = content.admin.learners.actions;

/** Row actions as data. The group admin's own row gets none (cannot_target_group_admin). */
export const LEARNER_ACTIONS: Record<LearnerAction, ActionConfig> = {
  // Name, and the employee code once the backend has it.
  edit: {
    label: features.employeeCode ? copy.edit : copy.rename,
    icon: PencilLine,
    isAvailable: () => true,
  },
  resend: {label: copy.resend, icon: Mail, isAvailable: l => l.status === 'pending'},
  // A blocked member cannot become staff (`cannot_be_staff`); taking it away stays possible.
  makeStaff: {
    label: copy.makeStaff,
    icon: UserCheck,
    isAvailable: l => !l.is_staff && l.status !== 'blocked',
  },
  removeStaff: {label: copy.removeStaff, icon: UserX, isAvailable: l => l.is_staff},
  block: {
    label: copy.block,
    icon: Ban,
    isDestructive: true,
    isAvailable: l => l.status !== 'blocked',
  },
  unblock: {label: copy.unblock, icon: LockOpen, isAvailable: l => l.status === 'blocked'},
  remove: {label: copy.remove, icon: UserMinus, isDestructive: true, isAvailable: () => true},
};

export const LEARNER_ACTION_ORDER: readonly LearnerAction[] = [
  'edit',
  'resend',
  'makeStaff',
  'removeStaff',
  'block',
  'unblock',
  'remove',
];

export function availableActions(learner: GroupLearner): LearnerAction[] {
  if (learner.is_group_admin) return [];
  return LEARNER_ACTION_ORDER.filter(action => LEARNER_ACTIONS[action].isAvailable(learner));
}
