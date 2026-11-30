import {z} from 'zod';
import type {SurveyAnswer, SurveyQuestion} from './types';

/**
 * Survey form ↔ API. Form fields are named by position (`q0`, `q1`…) so question ids never
 * clash with react-hook-form's dotted paths; `fieldMap` routes server errors (keyed by
 * question id) back to them.
 */
export type SurveyValues = Record<string, string | string[]>;

export const surveyField = (index: number) => `q${index}`;

export interface SurveyMessages {
  required: string;
  chooseOne: string;
  chooseAny: string;
  tooLong: (max: number) => string;
}

export function surveyDefaults(questions: readonly SurveyQuestion[]): SurveyValues {
  return Object.fromEntries(
    questions.map((question, index) => [
      surveyField(index),
      question.kind === 'multiple' ? [] : '',
    ]),
  );
}

/** Same rules as the server: required answers, text length, one choice for `single`. */
export function surveySchema(questions: readonly SurveyQuestion[], messages: SurveyMessages) {
  const shape = Object.fromEntries(
    questions.map((question, index) => {
      if (question.kind === 'multiple') {
        const list = z.array(z.string());
        return [surveyField(index), question.is_required ? list.min(1, messages.chooseAny) : list];
      }
      if (question.kind === 'single') {
        const value = z.string();
        return [
          surveyField(index),
          question.is_required ? value.min(1, messages.chooseOne) : value,
        ];
      }
      let text = z.string().trim();
      if (question.max_length)
        text = text.max(question.max_length, messages.tooLong(question.max_length));
      return [surveyField(index), question.is_required ? text.min(1, messages.required) : text];
    }),
  );
  return z.object(shape);
}

/** Server error key (question id) for each form field. */
export function surveyFieldMap(questions: readonly SurveyQuestion[]): Record<string, string> {
  return Object.fromEntries(questions.map((question, index) => [surveyField(index), question.id]));
}

export function toSurveyAnswers(
  questions: readonly SurveyQuestion[],
  values: SurveyValues,
): SurveyAnswer[] {
  return questions.map((question, index) => {
    const value = values[surveyField(index)];
    if (question.kind === 'text') {
      const text = typeof value === 'string' ? value.trim() : '';
      return {question_id: question.id, text: text || null, option_ids: []};
    }
    const ids = Array.isArray(value) ? value : value ? [value] : [];
    return {question_id: question.id, text: null, option_ids: ids};
  });
}

/** Readable answer for the summary, or null when the question was skipped. */
export function answerText(
  question: Pick<SurveyQuestion, 'id' | 'kind' | 'options'>,
  answers: readonly SurveyAnswer[],
) {
  const answer = answers.find(item => item.question_id === question.id);
  if (!answer) return null;
  if (question.kind === 'text') return answer.text || null;
  const labels = question.options
    .filter(option => answer.option_ids.includes(option.id))
    .map(option => option.label);
  return labels.length ? labels.join(', ') : null;
}
