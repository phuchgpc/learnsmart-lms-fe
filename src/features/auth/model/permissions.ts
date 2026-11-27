import type {CurrentUser, UserRole} from './types';

/**
 * Permissions as data. The UI uses them only to hide menus and block routes — the API
 * always re-checks (integration doc §6.1).
 */
export const PERMISSIONS = [
  'learn',
  'admin.access',
  'dashboard.view',
  'users.manage',
  'groups.manage',
  'topics.manage',
  'library.view',
  // Not granted to any SPA role yet: the backend does these in Django Admin (super admin).
  'assignments.manage',
  'catalog.manage',
  'content.upload',
  'certificates.manage',
  'staff.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_GRANTS: Record<UserRole, readonly Permission[]> = {
  learner: ['learn'],
  group_admin: [
    'admin.access',
    'dashboard.view',
    'users.manage',
    'groups.manage',
    'topics.manage',
    'library.view',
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

/** Main role, for labels: group admin outranks learner. */
export function primaryRole(user: CurrentUser): UserRole | null {
  if (isGroupAdmin(user)) return 'group_admin';
  return user.roles.includes('learner') ? 'learner' : null;
}
