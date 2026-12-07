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
  // The group list, and editing a group (name, cover, accent color).
  'groups.manage',
  // Open a group's management area: group admins and the group's course admin.
  'groups.access',
  'courses.view',
  // How the group takes its courses (required, in order) — never the course content.
  'courses.settings',
  'topics.manage',
  'library.view',
  // Learning paths: each group owns its own; the group's course admin manages them (info, cover,
  // the group's courses in them).
  'paths.manage',
  'staff.manage',
  // Course content: courses, modules, lessons, uploads, the resource library. Master admins only.
  'catalog.manage',
  'content.upload',
  'certificates.manage',
  // Not granted to any SPA role yet: the backend does it in Django Admin (super admin).
  'assignments.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Role → permissions (SAD 5.7). Master admin's "everything" is limited to the areas the SPA
 * has: the group screens work per administered group, so master admins see staff and
 * catalog only until the backend lets them see every group. A course admin (one per group, one
 * group each) works inside their group's courses, library and learning paths (the paths are the
 * group's own); the course content itself is the master admin's.
 */
const ROLE_GRANTS: Record<UserRole, readonly Permission[]> = {
  learner: ['learn'],
  group_admin: [
    'admin.access',
    // The reports API is not built yet: the screens only exist on the mock backend.
    ...(features.dashboard ? (['dashboard.view'] as const) : []),
    'surveys.view',
    'users.manage',
    'groups.manage',
    'groups.access',
    // Group admins look at their group's courses (details, reports) but change nothing about
    // them — settings and topics are the course admin's, so `courses.settings` and
    // `topics.manage` are not theirs.
    'courses.view',
    'library.view',
  ],
  course_admin: [
    'admin.access',
    'groups.access',
    'courses.view',
    'courses.settings',
    'topics.manage',
    'library.view',
    'paths.manage',
  ],
  master_admin: [
    'admin.access',
    'staff.manage',
    'catalog.manage',
    'content.upload',
    'certificates.manage',
  ],
};

export function getPermissions(user: CurrentUser | null): ReadonlySet<Permission> {
  const granted = new Set<Permission>();
  user?.roles.forEach(role => ROLE_GRANTS[role]?.forEach(permission => granted.add(permission)));
  return granted;
}

export function isGroupAdmin(user: CurrentUser): boolean {
  return user.roles.includes('group_admin');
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
