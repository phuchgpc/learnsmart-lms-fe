import type {PageParams} from '@/lib/api/pagination';

/** Group survey results (integration doc §8.6). Counts cover the group's current members. */
export type SurveyQuestionKind = 'text' | 'single' | 'multi';

export type SurveyListItem = {
  id: string;
  title: string;
  lesson: {id: string; title: string};
  module: {id: string; title: string};
  course: {id: string; title: string};
  /** Current members who submitted. */
  respondents: number;
  /** Current members of the group (the group admin included). */
  members: number;
};

export type SurveyChoiceResult = {
  id: string;
  text: string;
  count: number;
  /** count / respondents × 100, rounded; `multi` questions can add up to more than 100. */
  percent: number;
};

export type SurveyQuestionResult = {
  id: string;
  text: string;
  kind: SurveyQuestionKind;
  is_required: boolean;
  order: number;
  /** Members who answered this question. */
  answered: number;
  /** Empty for `text` questions: read their answers with `listTextAnswers`. */
  choices: SurveyChoiceResult[];
};

export type SurveySummary = SurveyListItem & {
  questions: SurveyQuestionResult[];
};

/** A text answer, with the name of who wrote it (surveys are not anonymous). */
export type SurveyTextAnswer = {
  learner: {id: string; full_name: string; email: string; employee_code?: string | null};
  text: string;
  submitted_at: string;
};

export type SurveyListParams = PageParams & {course?: string};
