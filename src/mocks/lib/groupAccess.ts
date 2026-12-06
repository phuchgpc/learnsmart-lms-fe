import type {GroupRecord, UserRecord} from '../data/records';
import {canSeeGroup, findGroup, isGroupAdminOf, isStaffOf} from '../db';
import {apiError, permissionDenied, validationError} from './http';

/**
 * Group permission rules (integration doc §8): no access or unknown id → 404
 * `group_not_found` (hides existence); visible but not the admin (or, at level `staff`, not
 * course staff either) → 403 `permission_denied`.
 */
export type GroupAccess = {group: GroupRecord; error?: never} | {group?: never; error: Response};

export function resolveGroup(
  groupId: string | null | undefined,
  user: UserRecord,
  level: 'member' | 'staff' | 'admin',
): GroupAccess {
  if (!groupId) return {error: validationError({group: ['Trường này là bắt buộc.']})};
  const group = findGroup(groupId);
  if (!group || !canSeeGroup(group, user.id)) {
    return {error: apiError(404, 'group_not_found', 'Không tìm thấy nhóm.')};
  }
  if (level === 'admin' && !isGroupAdminOf(group, user.id)) {
    return {error: permissionDenied('Chỉ group admin mới được thực hiện.')};
  }
  if (level === 'staff' && !isGroupAdminOf(group, user.id) && !isStaffOf(group, user.id)) {
    return {error: permissionDenied('Chỉ group admin hoặc nhân sự khoá học mới được thực hiện.')};
  }
  return {group};
}
