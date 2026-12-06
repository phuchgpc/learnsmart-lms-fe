import {useQueries} from '@tanstack/react-query';
import {useGroups} from '@/features/admin-groups';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {learnerApi} from '../api/learnerApi';
import {learnerKeys} from '../api/queries';

/**
 * The learner's groups that grant a course: only worth asking when the learner is in more than
 * one group (the rules — free / sequential, optional lessons — can differ per group).
 */
export function useCourseGroups(courseId: string) {
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  const groups = groupsQuery.data?.results ?? [];
  const isSeveral = groups.length > 1;
  const params = (groupId: string) => ({group: groupId, pageSize: MAX_PAGE_SIZE});
  const results = useQueries({
    queries: groups.map(group => ({
      queryKey: learnerKeys.courses(params(group.id)),
      queryFn: () => learnerApi.listCourses(params(group.id)),
      enabled: isSeveral,
    })),
  });
  if (!isSeveral) return [];
  return groups.filter((_, index) =>
    results[index]?.data?.results.some(course => course.id === courseId),
  );
}
