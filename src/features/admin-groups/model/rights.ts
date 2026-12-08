import type {GroupRights} from '@/features/auth/model/permissions';
import type {Group} from './types';

/** What the current user may do in a group, read from the group's own flags. */
export function groupRights(group: Pick<Group, 'is_admin' | 'is_course_admin'>): GroupRights {
  return {isAdmin: group.is_admin, isCourseAdmin: group.is_course_admin};
}
