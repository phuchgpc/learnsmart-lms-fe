import {
  LockOpen,
  Lock,
  Mail,
  PencilLine,
  ShieldCheck,
  UserMinus,
  type LucideIcon,
} from 'lucide-react';
import {content} from '@/content/vi';
import type {StaffMember} from '../model/types';

export type StaffAction = 'edit' | 'rename' | 'resend' | 'lock' | 'unlock' | 'remove';

interface ActionConfig {
  label: string;
  icon: LucideIcon;
  isDestructive?: boolean;
  /** Shown for this member? (proposed API rules, docs/staff-api-de-xuat.md) */
  isAvailable: (member: StaffMember) => boolean;
}

const copy = content.staff.actions;

/** Actions on a staff member as data. A locked pending member must be unlocked first. */
export const STAFF_ACTIONS: Record<StaffAction, ActionConfig> = {
  edit: {label: copy.edit, icon: ShieldCheck, isAvailable: () => true},
  rename: {label: copy.rename, icon: PencilLine, isAvailable: () => true},
  resend: {label: copy.resend, icon: Mail, isAvailable: m => m.status === 'pending'},
  lock: {
    label: copy.lock,
    icon: Lock,
    isDestructive: true,
    isAvailable: m => m.status !== 'locked',
  },
  unlock: {label: copy.unlock, icon: LockOpen, isAvailable: m => m.status === 'locked'},
  remove: {label: copy.remove, icon: UserMinus, isDestructive: true, isAvailable: () => true},
};

const ORDER: readonly StaffAction[] = ['edit', 'rename', 'resend', 'lock', 'unlock', 'remove'];

/** Actions for a member, in menu order; `exclude` drops some (e.g. "edit" on its own page). */
export function availableStaffActions(
  member: StaffMember,
  exclude: readonly StaffAction[] = [],
): StaffAction[] {
  return ORDER.filter(
    action => !exclude.includes(action) && STAFF_ACTIONS[action].isAvailable(member),
  );
}
