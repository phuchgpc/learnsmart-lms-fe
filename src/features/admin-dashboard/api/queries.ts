import {keepPreviousData, useQuery} from '@tanstack/react-query';
import type {CourseLearnerListParams, DashboardParams} from '../model/types';
import {reportsApi} from './reportsApi';

/**
 * Reports read live learning data: they refetch when the admin comes back to the tab
 * (TanStack default). Switching the dashboard's group shows a loading state, never the
 * previous group's numbers; paged lists keep the previous page while the next one loads.
 */
export const reportKeys = {
  all: ['reports'] as const,
  dashboard: (params: DashboardParams) => [...reportKeys.all, 'dashboard', params] as const,
  course: (groupId: string, courseId: string) =>
    [...reportKeys.all, 'course', groupId, courseId] as const,
  courseLearners: (groupId: string, courseId: string, params: CourseLearnerListParams) =>
    [...reportKeys.course(groupId, courseId), 'learners', params] as const,
  learner: (groupId: string, userId: string) =>
    [...reportKeys.all, 'learner', groupId, userId] as const,
};

export function useDashboard(params: DashboardParams) {
  return useQuery({
    queryKey: reportKeys.dashboard(params),
    queryFn: () => reportsApi.getDashboard(params),
  });
}

export function useCourseReport(groupId: string, courseId: string) {
  return useQuery({
    queryKey: reportKeys.course(groupId, courseId),
    queryFn: () => reportsApi.getCourseReport(groupId, courseId),
  });
}

export function useCourseLearners(
  groupId: string,
  courseId: string,
  params: CourseLearnerListParams,
) {
  return useQuery({
    queryKey: reportKeys.courseLearners(groupId, courseId, params),
    queryFn: () => reportsApi.listCourseLearners(groupId, courseId, params),
    placeholderData: keepPreviousData,
  });
}

export function useLearnerProgress(groupId: string, userId: string) {
  return useQuery({
    queryKey: reportKeys.learner(groupId, userId),
    queryFn: () => reportsApi.getLearnerProgress(groupId, userId),
  });
}
