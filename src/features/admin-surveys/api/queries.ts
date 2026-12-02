import {keepPreviousData, useQuery} from '@tanstack/react-query';
import type {PageParams} from '@/lib/api/pagination';
import type {SurveyListParams} from '../model/types';
import {surveysApi} from './surveysApi';

export const surveyKeys = {
  all: ['group-surveys'] as const,
  list: (groupId: string, params: SurveyListParams) =>
    [...surveyKeys.all, groupId, 'list', params] as const,
  detail: (groupId: string, surveyId: string) =>
    [...surveyKeys.all, groupId, 'detail', surveyId] as const,
  answers: (groupId: string, surveyId: string, questionId: string, params: PageParams) =>
    [...surveyKeys.detail(groupId, surveyId), 'answers', questionId, params] as const,
};

export function useSurveys(groupId: string, params: SurveyListParams = {}) {
  return useQuery({
    queryKey: surveyKeys.list(groupId, params),
    queryFn: () => surveysApi.list(groupId, params),
    placeholderData: keepPreviousData,
  });
}

export function useSurvey(groupId: string, surveyId: string) {
  return useQuery({
    queryKey: surveyKeys.detail(groupId, surveyId),
    queryFn: () => surveysApi.get(groupId, surveyId),
  });
}

export function useSurveyTextAnswers(
  groupId: string,
  surveyId: string,
  questionId: string,
  params: PageParams,
  isEnabled: boolean,
) {
  return useQuery({
    queryKey: surveyKeys.answers(groupId, surveyId, questionId, params),
    queryFn: () => surveysApi.listTextAnswers(groupId, surveyId, questionId, params),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}
