import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {SupportContact} from '../model/types';

/** Proposed (mock only, see features.supportContacts). */
export const supportApi = {
  /**
   * The admins of the groups the user is an active member of (not blocked), by group name.
   * Groups the user administers themselves are left out.
   */
  listContacts() {
    return apiRequest<Paginated<SupportContact>>(endpoints.meContacts, {
      query: toPageQuery({pageSize: 100}),
    });
  },
};
