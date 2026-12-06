import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {PageParams} from '@/lib/api/pagination';
import type {GroupCourseListParams, GroupCourseUpdate, GroupUpdate} from '../model/types';
import {groupsApi} from './groupsApi';

export const groupKeys = {
  all: ['groups'] as const,
  list: (page: PageParams) => [...groupKeys.all, 'list', page] as const,
  detail: (groupId: string) => [...groupKeys.all, 'detail', groupId] as const,
  topics: (groupId: string) => [...groupKeys.all, groupId, 'topics'] as const,
  topicList: (groupId: string, page: PageParams) => [...groupKeys.topics(groupId), page] as const,
  courses: (groupId: string) => [...groupKeys.all, groupId, 'courses'] as const,
  courseList: (groupId: string, params: GroupCourseListParams) =>
    [...groupKeys.courses(groupId), params] as const,
  course: (groupId: string, courseId: string) =>
    [...groupKeys.courses(groupId), 'detail', courseId] as const,
};

/* Groups ------------------------------------------------------------------ */

export function useGroups(page: PageParams = {}) {
  return useQuery({
    queryKey: groupKeys.list(page),
    queryFn: () => groupsApi.listGroups(page),
    placeholderData: keepPreviousData,
  });
}

export function useGroup(groupId: string) {
  return useQuery({
    queryKey: groupKeys.detail(groupId),
    queryFn: () => groupsApi.getGroup(groupId),
  });
}

function useInvalidateGroups() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({queryKey: groupKeys.all});
}

export function useUpdateGroup(groupId: string) {
  const invalidate = useInvalidateGroups();
  return useMutation({
    mutationFn: (changes: GroupUpdate) => groupsApi.updateGroup(groupId, changes),
    onSuccess: invalidate,
  });
}

export function useUploadGroupCover(groupId: string) {
  const invalidate = useInvalidateGroups();
  return useMutation({
    mutationFn: (image: File) => groupsApi.uploadCover(groupId, image),
    onSuccess: invalidate,
  });
}

export function useDeleteGroupCover(groupId: string) {
  const invalidate = useInvalidateGroups();
  return useMutation({mutationFn: () => groupsApi.deleteCover(groupId), onSuccess: invalidate});
}

/* Topics ------------------------------------------------------------------ */

export function useTopics(groupId: string, page: PageParams = {}) {
  return useQuery({
    queryKey: groupKeys.topicList(groupId, page),
    queryFn: () => groupsApi.listTopics(groupId, page),
  });
}

function useInvalidateTopics(groupId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({queryKey: groupKeys.topics(groupId)}),
      queryClient.invalidateQueries({queryKey: groupKeys.courses(groupId)}),
    ]);
}

export function useCreateTopic(groupId: string) {
  const invalidate = useInvalidateTopics(groupId);
  return useMutation({
    mutationFn: (name: string) => groupsApi.createTopic(groupId, name),
    onSuccess: invalidate,
  });
}

export function useRenameTopic(groupId: string) {
  const invalidate = useInvalidateTopics(groupId);
  return useMutation({
    mutationFn: ({topicId, name}: {topicId: string; name: string}) =>
      groupsApi.renameTopic(groupId, topicId, name),
    onSuccess: invalidate,
  });
}

export function useDeleteTopic(groupId: string) {
  const invalidate = useInvalidateTopics(groupId);
  return useMutation({
    mutationFn: (topicId: string) => groupsApi.deleteTopic(groupId, topicId),
    onSuccess: invalidate,
  });
}

/* Assigned courses ----------------------------------------------------------- */

export function useGroupCourses(groupId: string, params: GroupCourseListParams = {}) {
  return useQuery({
    queryKey: groupKeys.courseList(groupId, params),
    queryFn: () => groupsApi.listGroupCourses(groupId, params),
    placeholderData: keepPreviousData,
  });
}

/** Changes one assigned course for this group only: its topics and/or how it is taken. */
/** One course with its lessons as this group takes them; idle while `courseId` is null. */
export function useGroupCourse(groupId: string, courseId: string | null) {
  return useQuery({
    queryKey: groupKeys.course(groupId, courseId ?? ''),
    queryFn: () => groupsApi.getGroupCourse(groupId, courseId ?? ''),
    enabled: courseId !== null,
  });
}

export function useUpdateGroupCourse(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({courseId, changes}: {courseId: string; changes: GroupCourseUpdate}) =>
      groupsApi.updateGroupCourse(groupId, courseId, changes),
    onSuccess: () => queryClient.invalidateQueries({queryKey: groupKeys.courses(groupId)}),
  });
}
