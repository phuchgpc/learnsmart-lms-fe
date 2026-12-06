import {useAccentSource, useActiveGroup} from '@/features/accent';
import {useGroups} from '@/features/admin-groups';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';

/**
 * The learner area wears the color of the group the learner is in: their only group, or the
 * one picked in the dashboard's filter. "All groups" (and a failed load) keep the default.
 * Black until the groups have loaded.
 */
export function useLearnerAccent() {
  const {data, isPending} = useGroups({pageSize: MAX_PAGE_SIZE});
  const [activeId] = useActiveGroup();
  const groups = data?.results;
  const group = groups?.length === 1 ? groups[0] : groups?.find(other => other.id === activeId);
  useAccentSource(isPending, group?.accent_color);
}
