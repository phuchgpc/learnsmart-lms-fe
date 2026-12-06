import {EMPLOYEE_CODE_MAX} from '@/features/admin-users/model/types';
import {db, findUser} from '../db';
import {apiError} from './http';

/**
 * Employee code (proposed, docs/backend-thay-doi-tu-frontend.md §9): the person's ID at their
 * company. Optional; trimmed, and empty means none (null). Compared without case. Two members
 * of the same group cannot share one.
 */

/** What the API stores: trimmed, '' → null. Anything but a string or null reads as null. */
export function normalizeEmployeeCode(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

/** Field problem for a raw value, or null when it is fine (absent and null are fine). */
export function employeeCodeProblem(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return 'Mã số nhân viên không hợp lệ.';
  return raw.trim().length > EMPLOYEE_CODE_MAX
    ? `Mã số nhân viên tối đa ${EMPLOYEE_CODE_MAX} ký tự.`
    : null;
}

const same = (a: string, b: string) => a.toLocaleLowerCase('vi') === b.toLocaleLowerCase('vi');

/**
 * Another member of these groups already has this code? `exceptUserId` is the person the code
 * is for (their own code is not a clash).
 */
export function isEmployeeCodeTaken(
  code: string,
  groupIds: readonly string[],
  exceptUserId?: string,
): boolean {
  return db.memberships.some(member => {
    if (!groupIds.includes(member.group_id) || member.user_id === exceptUserId) return false;
    const other = findUser(member.user_id)?.employee_code;
    return Boolean(other && same(other, code));
  });
}

/** Groups the user is a member of: a new code must be free in each of them. */
export const groupIdsOf = (userId: string) =>
  db.memberships.filter(member => member.user_id === userId).map(member => member.group_id);

const TAKEN = 'Mã số nhân viên này đã có người khác dùng trong lớp.';

export const employeeCodeTaken = () =>
  apiError(409, 'employee_code_taken', TAKEN, {employee_code: [TAKEN]});
