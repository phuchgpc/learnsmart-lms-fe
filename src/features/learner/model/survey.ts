import {z} from 'zod';
import {SURVEY_TEXT_MAX_LENGTH} from './types';
import type {LessonSurveyAnswer, LessonSurveyQuestion, SurveyAnswer, SurveyQuestion} from './types';

/**
 * Survey form ↔ API (integration doc §7.8). Form fields are named by position (`q0`, `q1`…) so
 * question ids never clash with react-hook-form's dotted paths; `fieldMap` routes server errors
 * (keyed by question id) back to them.
 */
export type SurveyValues = Record<string, string | string[]>;

export const surveyField = (index: number) => `q${index}`;

export interface SurveyMessages {
  required: string;
  chooseOne: string;
  chooseAny: string;
  tooLong: (max: number) => string;
}

export function surveyDefaults(questions: readonly LessonSurveyQuestion[]): SurveyValues {
  return Object.fromEntries(
    questions.map((question, index) => [surveyField(index), question.kind === 'multi' ? [] : '']),
  );
}

/** Same rules as the server: required answers, text length, one choice for `single`. */
export function surveySchema(questions: readonly LessonSurveyQuestion[], messages: SurveyMessages) {
  const shape = Object.fromEntries(
    questions.map((question, index) => {
      if (question.kind === 'multi') {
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
      const text = z
        .string()
        .trim()
        .max(SURVEY_TEXT_MAX_LENGTH, {
          error: messages.tooLong(SURVEY_TEXT_MAX_LENGTH),
        });
      return [surveyField(index), question.is_required ? text.min(1, messages.required) : text];
    }),
  );
  return z.object(shape);
}

/** Server error key (question id) for each form field. */
export function surveyFieldMap(questions: readonly LessonSurveyQuestion[]): Record<string, string> {
  return Object.fromEntries(questions.map((question, index) => [surveyField(index), question.id]));
}

/** Skipped optional questions are left out of the body (doc §7.8). */
export function toSurveyAnswers(
  questions: readonly LessonSurveyQuestion[],
  values: SurveyValues,
): LessonSurveyAnswer[] {
  const answers: LessonSurveyAnswer[] = [];
  questions.forEach((question, index) => {
    const value = values[surveyField(index)];
    if (question.kind === 'text') {
      const text = typeof value === 'string' ? value.trim() : '';
      if (text) answers.push({question_id: question.id, text});
      return;
    }
    const ids = Array.isArray(value) ? value : value ? [value] : [];
    if (ids.length) answers.push({question_id: question.id, choice_ids: ids});
  });
  return answers;
}

/** Readable answer for the read-only summary, or null when the question was skipped. */
export function lessonAnswerText(
  question: Pick<LessonSurveyQuestion, 'id' | 'kind' | 'choices'>,
  answers: readonly LessonSurveyAnswer[],
) {
  const answer = answers.find(item => item.question_id === question.id);
  if (!answer) return null;
  if (question.kind === 'text') return answer.text || null;
  const labels = question.choices
    .filter(choice => answer.choice_ids?.includes(choice.id))
    .map(choice => choice.text);
  return labels.length ? labels.join(', ') : null;
}

/**
 * Same for the admin reports (mock-only shape, see admin-dashboard): `option_ids` / `options`.
 * Goes away with the per-learner response list, which the backend does not provide.
 */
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
