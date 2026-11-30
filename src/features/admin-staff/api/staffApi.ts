import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  NewStaffMember,
  StaffListParams,
  StaffMember,
  StaffPermissions,
  StaffScopeOptions,
} from '../model/types';

/** Staff and module permissions — master admin only (proposed, docs/staff-api-de-xuat.md). */
export const staffApi = {
  list({search, status, module, ...page}: StaffListParams) {
    return apiRequest<Paginated<StaffMember>>(endpoints.staff, {
      query: {search, status, module, ...toPageQuery(page)},
    });
  },

  /** 404 `staff_not_found`. */
  get(userId: string) {
    return apiRequest<StaffMember>(endpoints.staffMember(userId));
  },

  /** Every group (with its current admin) and course a master admin can hand out. */
  scopeOptions() {
    return apiRequest<StaffScopeOptions>(endpoints.staffScopeOptions);
  },

  /** New email: pending account + invitation. Existing account: rights added, no mail.
   *  409 `already_staff`; 400 `validation_error` (also `errors.permissions`). */
  add(member: NewStaffMember) {
    return apiRequest<StaffMember>(endpoints.staff, {method: 'POST', body: member});
  },

  rename(userId: string, fullName: string) {
    return apiRequest<StaffMember>(endpoints.staffMember(userId), {
      method: 'PATCH',
      body: {full_name: fullName},
    });
  },

  /** Replaces every right. A group held by someone else moves to this member. */
  setPermissions(userId: string, permissions: StaffPermissions) {
    return apiRequest<StaffMember>(endpoints.staffPermissions(userId), {
      method: 'PUT',
      body: permissions,
    });
  },

  /** Removes the staff rights; the account and its learning data stay. */
  remove(userId: string) {
    return apiRequest<void>(endpoints.staffMember(userId), {method: 'DELETE'});
  },

  lock(userId: string) {
    return apiRequest<void>(endpoints.staffLock(userId), {method: 'POST'});
  },

  unlock(userId: string) {
    return apiRequest<void>(endpoints.staffUnlock(userId), {method: 'POST'});
  },

  /** Pending only. 409 `already_activated` | `account_locked`. Cancels the previous link. */
  resendInvitation(userId: string) {
    return apiRequest<void>(endpoints.staffResendInvitation(userId), {method: 'POST'});
  },
};
