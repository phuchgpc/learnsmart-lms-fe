import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiDownload, apiRequest} from '@/lib/api/request';
import type {
  GroupLearner,
  ImportResult,
  ImportTemplateType,
  LearnerListParams,
  LearnerUpdate,
  NewLearner,
} from '../model/types';

/**
 * Integration doc §8.2 — every call names the group: `?group=` for GET / DELETE,
 * `group` in the body for POST / PATCH.
 */
export const learnersApi = {
  list({group, search, status, ordering, ...page}: LearnerListParams) {
    return apiRequest<Paginated<GroupLearner>>(endpoints.learners, {
      query: {group, search, status, ordering, ...toPageQuery(page)},
    });
  },

  get(groupId: string, userId: string) {
    return apiRequest<GroupLearner>(endpoints.learner(userId), {query: {group: groupId}});
  },

  /** Creates the account (pending) and emails the invitation.
   *  409 `seat_limit_reached` | `already_member` | `employee_code_taken` (proposed). */
  add(learner: NewLearner) {
    return apiRequest<GroupLearner>(endpoints.learners, {method: 'POST', body: learner});
  },

  /** Only the fields sent change. 409 `employee_code_taken` (proposed). */
  update(groupId: string, userId: string, changes: LearnerUpdate) {
    return apiRequest<GroupLearner>(endpoints.learner(userId), {
      method: 'PATCH',
      query: {group: groupId},
      body: {group: groupId, ...changes},
    });
  },

  /** 400 `cannot_target_group_admin` | `cannot_target_self`. */
  remove(groupId: string, userId: string) {
    return apiRequest<void>(endpoints.learner(userId), {
      method: 'DELETE',
      query: {group: groupId},
    });
  },

  block(groupId: string, userId: string) {
    return apiRequest<void>(endpoints.learnerBlock(userId), {
      method: 'POST',
      body: {group: groupId},
    });
  },

  unblock(groupId: string, userId: string) {
    return apiRequest<void>(endpoints.learnerUnblock(userId), {
      method: 'POST',
      body: {group: groupId},
    });
  },

  /** Pending only. 409 `already_activated` | `account_locked`. Cancels the previous link. */
  resendInvitation(groupId: string, userId: string) {
    return apiRequest<void>(endpoints.learnerResendInvitation(userId), {
      method: 'POST',
      body: {group: groupId},
    });
  },

  /** Makes a member course staff. 400 `cannot_be_staff` (blocked) | `cannot_target_self` |
   *  `cannot_target_group_admin`; 404 `learner_not_found`. Returns the learner row. */
  setStaff(groupId: string, userId: string) {
    return apiRequest<GroupLearner>(endpoints.learnerStaff(userId), {
      method: 'POST',
      body: {group: groupId},
    });
  },

  /** Takes the course staff status away. Returns the learner row. */
  unsetStaff(groupId: string, userId: string) {
    return apiRequest<GroupLearner>(endpoints.learnerStaff(userId), {
      method: 'DELETE',
      query: {group: groupId},
    });
  },

  /** CSV / XLSX, ≤ 2 MB, ≤ 500 rows, all or nothing.
   *  400 `invalid_import_file` (row details in `errors`) | 409 `seat_limit_reached`. */
  import(groupId: string, file: File) {
    const body = new FormData();
    body.append('group', groupId);
    body.append('file', file);
    return apiRequest<ImportResult>(endpoints.learnersImport, {method: 'POST', body});
  },

  downloadImportTemplate(type: ImportTemplateType) {
    return apiDownload(endpoints.learnersImportTemplate, {query: {type}});
  },
};
