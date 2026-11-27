import {isGroupAdmin, type CurrentUser} from '@/features/auth';
import {paths} from './paths';

/**
 * Landing page after sign-in (integration doc §9): group admins → group management,
 * learners → their courses. Group admins are learners too and can switch from the account menu.
 */
export function homePathFor(user: CurrentUser): string {
  return isGroupAdmin(user) ? paths.admin.groups : paths.home;
}
