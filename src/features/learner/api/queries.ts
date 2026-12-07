import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';
import {hasErrorCode} from '@/lib/api/errors';
import {openDownloadUrl} from '@/lib/browser/download';
import type {LearningStatus} from '@/shared/model/learningStatus';
import type {CourseListParams, LessonDetail, LessonSurveyAnswer} from '../model/types';
import {learnerApi} from './learnerApi';

export const learnerKeys = {
  all: ['learner'] as const,
  courses: (params: CourseListParams) => [...learnerKeys.all, 'courses', params] as const,
  course: (courseId: string) => [...learnerKeys.all, 'course', courseId] as const,
  learningPaths: () => [...learnerKeys.all, 'learning-paths'] as const,
  lesson: (lessonId: string) => [...learnerKeys.all, 'lesson', lessonId] as const,
  certificates: () => [...learnerKeys.all, 'certificates'] as const,
};

/**
 * A SCORM launch is not shared data: every visit gets a fresh attempt token. Kept outside
 * `learnerKeys.all`, so refreshing progress never relaunches the player.
 */
const scormLaunchKey = (lessonId: string) => ['scorm-launch', lessonId] as const;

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

export function useLesson(lessonId: string) {
  return useQuery({
    queryKey: learnerKeys.lesson(lessonId),
    queryFn: () => learnerApi.getLesson(lessonId),
  });
}

export function useScormLaunch(lessonId: string, isEnabled: boolean) {
  return useQuery({
    queryKey: scormLaunchKey(lessonId),
    queryFn: () => learnerApi.launchScorm(lessonId),
    enabled: isEnabled,
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * Applies a lesson's new progress (from a video report): the lesson at once; when its status
 * changed, the course outline, course lists and paths are refetched too.
 */
export function useApplyLessonProgress() {
  const queryClient = useQueryClient();
  return useCallback(
    (lessonId: string, progress: {status: LearningStatus; percent?: number}) => {
      const key = learnerKeys.lesson(lessonId);
      const previous = queryClient.getQueryData<LessonDetail>(key)?.status;
      queryClient.setQueryData<LessonDetail>(key, lesson => {
        if (!lesson) return lesson;
        const {percent} = progress;
        return {
          ...lesson,
          status: progress.status,
          video: lesson.video && percent !== undefined ? {...lesson.video, percent} : lesson.video,
        };
      });
      if (previous !== progress.status) {
        void queryClient.invalidateQueries({
          queryKey: learnerKeys.all,
          predicate: query => query.queryKey[1] !== 'lesson',
        });
      }
    },
    [queryClient],
  );
}

/** Refetch progress shown elsewhere (course outline, lists) — e.g. after leaving a lesson. */
export function useRefreshLearnerProgress() {
  const queryClient = useQueryClient();
  return useCallback(
    () => void queryClient.invalidateQueries({queryKey: learnerKeys.all}),
    [queryClient],
  );
}

/** Sends the survey; the saved answers show at once and progress elsewhere refreshes. */
export function useSubmitSurvey(lessonId: string) {
  const queryClient = useQueryClient();
  const apply = useApplyLessonProgress();
  return useMutation({
    mutationFn: (answers: LessonSurveyAnswer[]) => learnerApi.submitSurvey(lessonId, answers),
    onSuccess: ({submitted_at, answers}) => {
      queryClient.setQueryData<LessonDetail>(learnerKeys.lesson(lessonId), lesson =>
        lesson?.survey ? {...lesson, survey: {...lesson.survey, submitted_at, answers}} : lesson,
      );
      // Submitting completes the lesson (doc §7.8).
      apply(lessonId, {status: 'completed'});
    },
    // Already sent (409): show the read-only answers.
    onError: error => {
      if (hasErrorCode(error, 'survey_already_submitted')) {
        void queryClient.invalidateQueries({queryKey: learnerKeys.lesson(lessonId)});
      }
    },
  });
}

export function useCertificates({isEnabled = true} = {}) {
  return useQuery({
    queryKey: learnerKeys.certificates(),
    queryFn: learnerApi.listCertificates,
    enabled: isEnabled,
  });
}

/** Fetches a fresh link and starts the download. */
export function useDownloadCertificate() {
  return useMutation({
    mutationFn: ({certificateId}: {certificateId: string; filename: string}) =>
      learnerApi.getCertificateDownload(certificateId),
    onSuccess: ({url}, {filename}) => openDownloadUrl(url, filename),
  });
}
