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
  /** Course settings and reports of a group: read by both admins, written by the course admin. */
  'courses.manage',
  /** The group's own learning paths: read by both admins, written by the course admin. */
  'paths.manage',
  'catalog.manage',
  'content.upload',
  // Giving courses to groups: master admins on the mock; the real backend does it in Django
  // Admin (super admin).
  'assignments.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Both group admins see everything in their groups, so they get the same screens; what each may
 * *change* is decided per group by `GroupRights` (the API always re-checks).
 */
const GROUP_ADMIN_SCREENS: readonly Permission[] = [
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
];

/** Role → permissions (SAD 5.7). Master admin exists on the mock backend only. */
const ROLE_GRANTS: Record<UserRole, readonly Permission[]> = {
  learner: ['learn'],
  group_admin: GROUP_ADMIN_SCREENS,
  course_admin: GROUP_ADMIN_SCREENS,
  master_admin: ['admin.access', 'catalog.manage', 'content.upload', 'assignments.manage'],
};

export function getPermissions(user: CurrentUser | null): ReadonlySet<Permission> {
  const granted = new Set<Permission>();
  user?.roles.forEach(role => ROLE_GRANTS[role]?.forEach(permission => granted.add(permission)));
  return granted;
}

export function isGroupAdmin(user: CurrentUser): boolean {
  return user.roles.includes('group_admin');
}

/** What the user may do in one group, from the group's own flags (`/groups/` items). */
export interface GroupRights {
  /** Group admin: manages the people (learners, EIDs) and the group's settings. */
  isAdmin: boolean;
  /** Course admin: manages the courses (topics, course rules, learning paths, library). */
  isCourseAdmin: boolean;
}

/** Either admin sees every screen of the group. */
export function canSeeGroup(rights: GroupRights): boolean {
  return rights.isAdmin || rights.isCourseAdmin;
}

/** Writes on people: learners, group settings. */
export function canManagePeople(rights: GroupRights): boolean {
  return rights.isAdmin;
}

/** Writes on courses: topics, course settings, learning paths, library delete. */
export function canManageCourses(rights: GroupRights): boolean {
  return rights.isCourseAdmin;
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
