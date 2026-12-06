import {useMemo} from 'react';
import {useAuth} from '@/features/auth';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {useGroups} from '../api/queries';

/**
 * Groups the user works on in the admin area: the ones they administer, and the one they are
 * course admin of. The live list (renames show at once), /me's until it loads.
 */
export function useAdministeredGroups() {
  const {user} = useAuth();
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  return useMemo(() => {
    const live = groupsQuery.data?.results.filter(group => group.is_admin || group.is_course_admin);
    if (live) return live;
    const courseGroup = user?.courseAdminGroup;
    const fallback = user?.adminGroups ?? [];
    return courseGroup && !fallback.some(group => group.id === courseGroup.id)
      ? [...fallback, courseGroup]
      : fallback;
  }, [groupsQuery.data, user?.adminGroups, user?.courseAdminGroup]);
}
