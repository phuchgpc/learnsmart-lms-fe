import type {GroupRecord, UserRecord} from '../data/records';
import {canSeeGroup, findGroup, isCourseAdminOf, isGroupAdminOf} from '../db';
import {apiError, permissionDenied, validationError} from './http';

/**
 * Group permission rules (integration doc §8): no access or unknown id → 404
 * `group_not_found` (hides existence); visible but not allowed → 403 `permission_denied`.
 *
 * Levels: `member` (any learner of the group, and its course admin), `admin` (the group admin:
 * learners, cover), `course_admin` (the group's course admin: how its courses are taken, topics)
 * and `staff` (either of the two).
 */
export type GroupAccess = {group: GroupRecord; error?: never} | {group?: never; error: Response};

export type GroupLevel = 'member' | 'admin' | 'course_admin' | 'staff';

const DENIED: Record<Exclude<GroupLevel, 'member'>, string> = {
  admin: 'Chỉ group admin mới được thực hiện.',
  course_admin: 'Chỉ admin khoá học của lớp mới được thực hiện.',
  staff: 'Chỉ admin của lớp mới được thực hiện.',
};

function isAllowed(group: GroupRecord, user: UserRecord, level: GroupLevel): boolean {
  switch (level) {
    case 'member':
      return true;
    case 'admin':
      return isGroupAdminOf(group, user.id);
    case 'course_admin':
      return isCourseAdminOf(group, user.id);
    case 'staff':
      return isGroupAdminOf(group, user.id) || isCourseAdminOf(group, user.id);
  }
}

export function resolveGroup(
  groupId: string | null | undefined,
  user: UserRecord,
  level: GroupLevel,
): GroupAccess {
  if (!groupId) return {error: validationError({group: ['Trường này là bắt buộc.']})};
  const group = findGroup(groupId);
  if (!group || !canSeeGroup(group, user.id)) {
    return {error: apiError(404, 'group_not_found', 'Không tìm thấy lớp.')};
  }
  if (level !== 'member' && !isAllowed(group, user, level)) {
    return {error: permissionDenied(DENIED[level])};
  }
  return {group};
}
