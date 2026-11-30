import {useMemo} from 'react';
import {useAuth} from '@/features/auth';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {useGroups} from '../api/queries';

/** Groups the user administers: the live list (renames show at once), /me's until it loads. */
export function useAdministeredGroups() {
  const {user} = useAuth();
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  return useMemo(
    () => groupsQuery.data?.results.filter(group => group.is_admin) ?? user?.adminGroups ?? [],
    [groupsQuery.data, user?.adminGroups],
  );
}
