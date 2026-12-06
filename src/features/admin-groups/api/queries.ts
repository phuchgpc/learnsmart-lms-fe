import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {PageParams} from '@/lib/api/pagination';
import {openDownloadUrl} from '@/lib/browser/download';
import type {
  CourseSettingsUpdate,
  GroupCertificateListParams,
  GroupCourseListParams,
  GroupUpdate,
} from '../model/types';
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
  courseSettings: (groupId: string, courseId: string) =>
    [...groupKeys.all, groupId, 'course-settings', courseId] as const,
  certificates: (groupId: string, params: GroupCertificateListParams) =>
    [...groupKeys.all, groupId, 'certificates', params] as const,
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

/** Topics are the group admin's: course staff do not load them (`isEnabled` false). */
export function useTopics(groupId: string, page: PageParams = {}, isEnabled = true) {
  return useQuery({
    queryKey: groupKeys.topicList(groupId, page),
    queryFn: () => groupsApi.listTopics(groupId, page),
    enabled: isEnabled,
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

export function useSetCourseTopics(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({courseId, topicIds}: {courseId: string; topicIds: string[]}) =>
      groupsApi.setCourseTopics(groupId, courseId, topicIds),
    onSuccess: () => queryClient.invalidateQueries({queryKey: groupKeys.courses(groupId)}),
  });
}

/* Course settings ------------------------------------------------------------------- */

export function useCourseSettings(groupId: string, courseId: string) {
  return useQuery({
    queryKey: groupKeys.courseSettings(groupId, courseId),
    queryFn: () => groupsApi.getCourseSettings(groupId, courseId),
  });
}

export function useSaveCourseSettings(groupId: string, courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: CourseSettingsUpdate) =>
      groupsApi.saveCourseSettings(groupId, courseId, settings),
    onSuccess: settings =>
      queryClient.setQueryData(groupKeys.courseSettings(groupId, courseId), settings),
  });
}

/* Certificates issued in the group ------------------------------------------------------ */

export function useGroupCertificates(groupId: string, params: GroupCertificateListParams = {}) {
  return useQuery({
    queryKey: groupKeys.certificates(groupId, params),
    queryFn: () => groupsApi.listCertificates(groupId, params),
    placeholderData: keepPreviousData,
  });
}

/** Fetches a fresh signed link and opens it in a new tab. */
export function useDownloadGroupCertificate(groupId: string) {
  return useMutation({
    mutationFn: ({certificateId}: {certificateId: string; filename?: string}) =>
      groupsApi.getCertificateDownload(groupId, certificateId),
    onSuccess: ({url}, {filename}) => openDownloadUrl(url, filename),
  });
}
