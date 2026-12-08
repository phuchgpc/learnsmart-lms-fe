import type {GroupRecord, UserRecord} from '../data/records';
import {canSeeGroup, findGroup, isCourseAdminOf, isGroupAdminOf} from '../db';
import {apiError, permissionDenied, validationError} from './http';

/**
 * Group permission rules (integration doc §8): no access or unknown id → 404
 * `group_not_found` (hides existence); visible but without the right → 403 `permission_denied`.
 * Levels: `member` (any active member), `oversee` (either admin, read), `admin` (group admin,
 * people), `courses` (course admin, courses).
 */
export type GroupAccess = {group: GroupRecord; error?: never} | {group?: never; error: Response};

export function resolveGroup(
  groupId: string | null | undefined,
  user: UserRecord,
  level: 'member' | 'oversee' | 'admin' | 'courses',
): GroupAccess {
  if (!groupId) return {error: validationError({group: ['Trường này là bắt buộc.']})};
  const group = findGroup(groupId);
  if (!group || !canSeeGroup(group, user.id)) {
    return {error: apiError(404, 'group_not_found', 'Không tìm thấy nhóm.')};
  }
  if (level === 'admin' && !isGroupAdminOf(group, user.id)) {
    return {error: permissionDenied('Chỉ group admin mới được thực hiện.')};
  }
  if (level === 'courses' && !isCourseAdminOf(group, user.id)) {
    return {error: permissionDenied('Chỉ admin khoá học mới được thực hiện.')};
  }
  if (level === 'oversee' && !isGroupAdminOf(group, user.id) && !isCourseAdminOf(group, user.id)) {
    return {error: permissionDenied('Chỉ group admin hoặc admin khoá học mới được thực hiện.')};
  }
  return {group};
}
