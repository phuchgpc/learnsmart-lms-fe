import {getPermissions, type CurrentUser, type Permission} from '@/features/auth';
import {paths} from './paths';

/** Admin landing pages, first match wins: group admins keep the group list. */
const ADMIN_HOMES: readonly (readonly [Permission, string])[] = [
  ['groups.manage', paths.admin.groups],
  // Course staff: the groups they work on.
  ['courses.manage', paths.admin.groups],
  ['catalog.manage', paths.admin.courses],
];

/** First admin page the user may open; null without admin access. */
export function adminHomePathFor(user: CurrentUser): string | null {
  const granted = getPermissions(user);
  return ADMIN_HOMES.find(([permission]) => granted.has(permission))?.[1] ?? null;
}

/**
 * Landing page after sign-in (integration doc §9): admins → their admin area, learners →
 * their courses. Admins who are learners too can switch from the account menu.
 */
export function homePathFor(user: CurrentUser): string {
  return adminHomePathFor(user) ?? paths.home;
}
