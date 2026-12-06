import {BookOpen, UsersRound, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import type {StaffMember, StaffModule} from '../model/types';

const copy = content.staff.modules;

interface ModuleConfig {
  icon: LucideIcon;
  label: string;
  description: string;
  /** Names of the groups this member holds in the module. */
  scopeNames: (member: StaffMember) => string[];
}

/** The two permission modules (SAD 5.7) as data. */
export const STAFF_MODULE_CONFIG: Record<StaffModule, ModuleConfig> = {
  groups: {
    icon: UsersRound,
    label: copy.groups.label,
    description: copy.groups.description,
    scopeNames: member => member.groups.map(group => group.name),
  },
  courses: {
    icon: BookOpen,
    label: copy.courses.label,
    description: copy.courses.description,
    scopeNames: member => (member.course_group ? [member.course_group.name] : []),
  },
};
