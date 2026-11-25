import type {AdminModule, CurrentUser, UserRole} from './types';

/**
 * Permission matrix (SAD 5.7) expressed as data. The API is the authority;
 * the UI uses this only to hide menus and block routes.
 */
export const PERMISSIONS = [
  'learn',
  'admin.access',
  'dashboard.view',
  'users.manage',
  'groups.manage',
  'assignments.manage',
  'catalog.manage',
  'content.upload',
  'library.view',
  'certificates.manage',
  'staff.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ADMIN_BASE: readonly Permission[] = ['admin.access', 'dashboard.view'];

/** What each admin module unlocks for a staff account. */
const MODULE_GRANTS: Record<AdminModule, readonly Permission[]> = {
  users: ['users.manage', 'groups.manage', 'assignments.manage'],
  courses: ['catalog.manage', 'content.upload', 'library.view'],
};

/** Role grants independent of modules. */
const ROLE_GRANTS: Record<UserRole, readonly Permission[]> = {
  learner: ['learn'],
  staff: ADMIN_BASE,
  master_admin: PERMISSIONS.filter(permission => permission !== 'learn'),
};

export function getPermissions(user: CurrentUser | null): ReadonlySet<Permission> {
  if (!user) return new Set();
  const granted = new Set<Permission>(ROLE_GRANTS[user.role]);
  if (user.role === 'staff') {
    user.modules.forEach(module => MODULE_GRANTS[module].forEach(p => granted.add(p)));
  }
  return granted;
}

export function isAdminRole(role: UserRole): boolean {
  return role === 'staff' || role === 'master_admin';
}
