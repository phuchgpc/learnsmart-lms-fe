import {features} from '@/config/features';
import type {CurrentUser, UserRole} from './types';

/**
 * Permissions as data. The UI uses them only to hide menus and block routes — the API
 * always re-checks (integration doc §6.1).
 */
export const PERMISSIONS = [
  'learn',
  'admin.access',
  'dashboard.view',
  'surveys.view',
  'users.manage',
  'groups.manage',
  'topics.manage',
  'library.view',
  'certificates.view',
  /** Course settings and reports of a group: group admins and course staff. */
  'courses.manage',
  /** The group's own learning paths (proposed, mock only): group admins and course staff. */
  'paths.manage',
  'catalog.manage',
  'content.upload',
  // Giving courses to groups: master admins on the mock; the real backend does it in Django
  // Admin (super admin).
  'assignments.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Role → permissions (SAD 5.7). Master admin's "everything" is limited to the areas the SPA
 * has: the group screens work per administered group, so master admins see staff and
 * catalog only until the backend lets them see every group.
 */
const ROLE_GRANTS: Record<UserRole, readonly Permission[]> = {
  learner: ['learn'],
  group_admin: [
    'admin.access',
    // The reports API is not built yet: the screens only exist on the mock backend.
    ...(features.dashboard ? (['dashboard.view'] as const) : []),
    'courses.manage',
    'paths.manage',
    'certificates.view',
    'surveys.view',
    'users.manage',
    'groups.manage',
    'topics.manage',
    'library.view',
  ],
  course_admin: ['admin.access', 'catalog.manage', 'content.upload'],
  master_admin: ['admin.access', 'catalog.manage', 'content.upload', 'assignments.manage'],
};

export function getPermissions(user: CurrentUser | null): ReadonlySet<Permission> {
  const granted = new Set<Permission>();
  user?.roles.forEach(role => ROLE_GRANTS[role]?.forEach(permission => granted.add(permission)));
  // Course staff of at least one group: only the group-course screens (settings, reports,
  // learning paths).
  if (user && user.staffGroups.length > 0) {
    granted.add('admin.access');
    granted.add('courses.manage');
    granted.add('paths.manage');
  }
  return granted;
}

export function isGroupAdmin(user: CurrentUser): boolean {
  return user.roles.includes('group_admin');
}

/** What the user may do in one group, from the group's own flags (`/groups/` items). */
export interface GroupRights {
  /** Manages the members, topics and library, and sees certificates. */
  isAdmin: boolean;
  /** Course staff: course settings and reports only. */
  isStaff: boolean;
}

/** Group admins and course staff may open a group's courses (settings, reports). */
export function canManageCourses(rights: GroupRights): boolean {
  return rights.isAdmin || rights.isStaff;
}

/** Highest role first, for labels. */
const ROLE_RANK: readonly UserRole[] = ['master_admin', 'group_admin', 'course_admin', 'learner'];

export function primaryRole(user: CurrentUser): UserRole | null {
  return ROLE_RANK.find(role => user.roles.includes(role)) ?? null;
}

/** The roles that administer something (everyone learns, so `learner` is left out), highest first. */
export function adminRoles(user: CurrentUser): UserRole[] {
  return ROLE_RANK.filter(role => role !== 'learner' && user.roles.includes(role));
}
