import {useMemo} from 'react';
import {useGroups} from '@/features/admin-groups';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {useCourses, useLearningPaths} from '../api/queries';
import {pickResumeCourse, summarizeCourses} from '../model/progress';
import {useTopicSections} from './useTopicSections';

/**
 * Everything the learner dashboard shows, optionally narrowed to one group:
 * learning paths (only their assigned courses), courses outside any path, the course to
 * resume, overall progress, the courses of each topic, and the groups (for the cover and the
 * group filter).
 */
export function useLearnerDashboard(requestedGroupId?: string) {
  const groupsQuery = useGroups({pageSize: MAX_PAGE_SIZE});
  const groups = groupsQuery.data?.results ?? [];
  // A remembered group the learner has left falls back to "all" once the groups are known.
  const groupId =
    groupsQuery.data && !groups.some(group => group.id === requestedGroupId)
      ? undefined
      : requestedGroupId;
  const coursesQuery = useCourses({group: groupId, pageSize: MAX_PAGE_SIZE});
  const pathsQuery = useLearningPaths();
  // Loaded alongside, never holding the page back: sections appear once they are known.
  const topics = useTopicSections(groupId ? [groupId] : groups.map(group => group.id));

  const courses = coursesQuery.data?.results;
  const allPaths = pathsQuery.data?.results;

  const view = useMemo(() => {
    if (!courses || !allPaths) return null;
    const visible = new Set(courses.map(course => course.id));
    const paths = allPaths
      .map(path => ({...path, courses: path.courses.filter(course => visible.has(course.id))}))
      .filter(path => path.courses.length > 0);
    const inPaths = new Set(paths.flatMap(path => path.courses.map(course => course.id)));
    return {
      paths,
      otherCourses: courses.filter(course => !inPaths.has(course.id)),
      summary: summarizeCourses(courses),
      resume: pickResumeCourse(courses),
    };
  }, [courses, allPaths]);

  const selectedGroup = groupId
    ? groups.find(group => group.id === groupId)
    : groups.length === 1
      ? groups[0]
      : undefined;

  return {
    view,
    topics,
    groups,
    selectedGroup,
    isPending: coursesQuery.isPending || pathsQuery.isPending,
    error: coursesQuery.error ?? pathsQuery.error,
    retry: () => Promise.all([coursesQuery.refetch(), pathsQuery.refetch()]),
  };
}
