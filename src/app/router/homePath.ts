import {isAdminRole, type CurrentUser} from '@/features/auth';
import {paths} from './paths';

/** Landing page after sign-in (SAD 5.3): staff → admin dashboard, learner → learning dashboard. */
export function homePathFor(user: CurrentUser): string {
  return isAdminRole(user.role) ? paths.admin.root : paths.home;
}
