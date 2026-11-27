import {keepPreviousData, useQuery} from '@tanstack/react-query';
import type {CourseListParams} from '../model/types';
import {learnerApi} from './learnerApi';

export const learnerKeys = {
  all: ['learner'] as const,
  courses: (params: CourseListParams) => [...learnerKeys.all, 'courses', params] as const,
  course: (courseId: string) => [...learnerKeys.all, 'course', courseId] as const,
  learningPaths: () => [...learnerKeys.all, 'learning-paths'] as const,
};

export function useCourses(params: CourseListParams = {}) {
  return useQuery({
    queryKey: learnerKeys.courses(params),
    queryFn: () => learnerApi.listCourses(params),
    placeholderData: keepPreviousData,
  });
}

export function useCourse(courseId: string) {
  return useQuery({
    queryKey: learnerKeys.course(courseId),
    queryFn: () => learnerApi.getCourse(courseId),
  });
}

export function useLearningPaths() {
  return useQuery({queryKey: learnerKeys.learningPaths(), queryFn: learnerApi.listLearningPaths});
}
