import {useQueries} from '@tanstack/react-query';
import {groupKeys, groupsApi} from '@/features/admin-groups';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {learnerApi} from '../api/learnerApi';
import {learnerKeys} from '../api/queries';
import type {CourseSummary} from '../model/types';

/** One topic's courses on the dashboard. */
export interface TopicSection {
  /** The topic's name: also what merges the same topic across groups. */
  name: string;
  courses: CourseSummary[];
}

const ALL = {pageSize: MAX_PAGE_SIZE} as const;

/**
 * The dashboard's topic sections for the groups in view: each group's topics
 * (`GET /groups/{id}/topics/`), then the learner's courses under each one
 * (`GET /courses/?group=&topic=`). Topics share a name across groups merge into one section;
 * a topic with no course the learner sees is left out. Sorted by name; empty while loading.
 */
export function useTopicSections(groupIds: readonly string[]): TopicSection[] {
  const topicQueries = useQueries({
    queries: groupIds.map(groupId => ({
      queryKey: groupKeys.topicList(groupId, ALL),
      queryFn: () => groupsApi.listTopics(groupId, ALL),
    })),
  });
  const topics = topicQueries.flatMap((query, index) =>
    (query.data?.results ?? []).map(topic => ({groupId: groupIds[index] ?? '', topic})),
  );

  const courseQueries = useQueries({
    queries: topics.map(({groupId, topic}) => {
      const params = {group: groupId, topic: topic.id, ...ALL};
      return {
        queryKey: learnerKeys.courses(params),
        queryFn: () => learnerApi.listCourses(params),
      };
    }),
  });

  const byName = new Map<string, Map<string, CourseSummary>>();
  topics.forEach(({topic}, index) => {
    const courses = courseQueries[index]?.data?.results ?? [];
    if (courses.length === 0) return;
    const section = byName.get(topic.name) ?? new Map<string, CourseSummary>();
    for (const course of courses) section.set(course.id, course);
    byName.set(topic.name, section);
  });

  return [...byName]
    .map(([name, courses]) => ({
      name,
      courses: [...courses.values()].sort((a, b) => a.title.localeCompare(b.title, 'vi')),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
