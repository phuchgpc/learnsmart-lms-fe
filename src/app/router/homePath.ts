import {getPermissions, type CurrentUser, type Permission} from '@/features/auth';
import {paths} from './paths';

type Granted = ReadonlySet<Permission>;

/**
 * Admin landing pages, first match wins: group admins keep the group list, a course admin lands
 * on their group's courses.
 */
const ADMIN_HOMES: readonly ((user: CurrentUser, granted: Granted) => string | null)[] = [
  (_, granted) => (granted.has('groups.manage') ? paths.admin.groups : null),
  (_, granted) => (granted.has('staff.manage') ? paths.admin.staff : null),
  (user, granted) =>
    granted.has('groups.access') && user.courseAdminGroup
      ? paths.admin.groupCourses(user.courseAdminGroup.id)
      : null,
  (_, granted) => (granted.has('catalog.manage') ? paths.admin.courses : null),
];

/** First admin page the user may open; null without admin access. */
export function adminHomePathFor(user: CurrentUser): string | null {
  const granted = getPermissions(user);
  for (const home of ADMIN_HOMES) {
    const path = home(user, granted);
    if (path) return path;
  }
  return null;
}

/**
 * Landing page after sign-in (integration doc §9): admins → their admin area, learners →
 * their courses. Admins who are learners too switch areas from the top bar.
 */
export function homePathFor(user: CurrentUser): string {
  return adminHomePathFor(user) ?? paths.home;
}
