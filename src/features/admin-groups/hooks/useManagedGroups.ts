import {useMemo} from 'react';
import {useAuth} from '@/features/auth';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {useGroups} from '../api/queries';

/**
 * Groups the user may open in the admin area: the ones they administer and the ones where they
 * are the course admin. The live list (renames show at once), /me's until it loads.
 */
export function useManagedGroups() {
  const {user} = useAuth();
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  return useMemo(
    () =>
      groupsQuery.data?.results.filter(group => group.is_admin || group.is_course_admin) ?? [
        ...(user?.adminGroups ?? []),
        ...(user?.courseAdminGroups ?? []).filter(
          other => !user?.adminGroups.some(admin => admin.id === other.id),
        ),
      ],
    [groupsQuery.data, user?.adminGroups, user?.courseAdminGroups],
  );
}
