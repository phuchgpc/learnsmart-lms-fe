import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type PageParams, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  SurveyListItem,
  SurveyListParams,
  SurveySummary,
  SurveyTextAnswer,
} from '../model/types';

/**
 * Survey results of a group (integration doc §8.6) — group admin of that group only.
 * 404 `group_not_found`, 404 `survey_not_found`, 404 `question_not_found`,
 * 400 `question_not_text`.
 */
export const surveysApi = {
  list(groupId: string, {course, ...page}: SurveyListParams = {}) {
    return apiRequest<Paginated<SurveyListItem>>(endpoints.groupSurveys(groupId), {
      query: {course, ...toPageQuery(page)},
    });
  },

  get(groupId: string, surveyId: string) {
    return apiRequest<SurveySummary>(endpoints.groupSurvey(groupId, surveyId));
  },

  /** Newest first. */
  listTextAnswers(groupId: string, surveyId: string, questionId: string, page: PageParams = {}) {
    return apiRequest<Paginated<SurveyTextAnswer>>(
      endpoints.groupSurveyAnswers(groupId, surveyId, questionId),
      {query: toPageQuery(page)},
    );
  },
};
