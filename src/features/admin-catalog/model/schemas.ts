import {z} from 'zod';
import {content} from '@/content/vi';
import type {SurveyQuestionKind} from '@/features/learner/model/types';
import {UPLOAD_KINDS, type CatalogLesson, type SurveyInput} from './types';

const copy = content.catalog;

/** Form schemas of the catalog screens. */

const TITLE_MAX = 200;
export const SURVEY_MAX_LENGTH = 5000;

const title = (required: string) => z.string().trim().min(1, required).max(TITLE_MAX);

export const courseInfoSchema = z.object({
  title: title(copy.courseInfo.titleRequired),
  description: z.string().max(2000),
  isRequired: z.boolean(),
  isSequential: z.boolean(),
});
export type CourseInfoValues = z.infer<typeof courseInfoSchema>;

export const moduleTitleSchema = z.object({title: title(copy.module.titleRequired)});
export type ModuleTitleValues = z.infer<typeof moduleTitleSchema>;

export const lessonInfoSchema = z.object({
  kind: z.enum(['video', 'scorm', 'survey']),
  title: title(copy.lesson.validation.titleRequired),
  /** Video lessons only: no skipping ahead. */
  isRequired: z.boolean(),
});
export type LessonInfoValues = z.infer<typeof lessonInfoSchema>;

/** Library upload: the kind decides which files the picker accepts. */
export const resourceUploadSchema = z.object({kind: z.enum(UPLOAD_KINDS)});
export type ResourceUploadValues = z.infer<typeof resourceUploadSchema>;

export const learningPathInfoSchema = z.object({
  title: title(copy.paths.info.validation.titleRequired),
  description: z.string().max(2000),
});
export type LearningPathInfoValues = z.infer<typeof learningPathInfoSchema>;

/* Survey editor ------------------------------------------------------------- */

const v = copy.survey.validation;
const CHOICE_KINDS: readonly SurveyQuestionKind[] = ['single', 'multiple'];

const surveyQuestionSchema = z
  .object({
    /** The saved question's id; null for a new one. (`id` is taken by useFieldArray.) */
    questionId: z.string().nullable(),
    kind: z.enum(['text', 'single', 'multiple']),
    prompt: z.string(),
    isRequired: z.boolean(),
    options: z.array(z.object({optionId: z.string().nullable(), label: z.string()})),
    /** Text questions: digits, '' = no limit (a text field, so it can be cleared). */
    maxLength: z.string(),
  })
  .superRefine((question, ctx) => {
    if (!question.prompt.trim()) {
      ctx.addIssue({code: 'custom', path: ['prompt'], message: v.promptRequired});
    }
    if (question.kind === 'text') {
      const max = question.maxLength.trim();
      const value = Number(max);
      if (max && (!/^\d+$/.test(max) || value < 1 || value > SURVEY_MAX_LENGTH)) {
        ctx.addIssue({code: 'custom', path: ['maxLength'], message: v.maxLength});
      }
      return;
    }
    if (question.options.length < 2) {
      ctx.addIssue({code: 'custom', path: ['options'], message: v.tooFewOptions});
    }
    const seen = new Set<string>();
    question.options.forEach((option, index) => {
      const label = option.label.trim().toLowerCase();
      if (!label) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'label'],
          message: v.optionRequired,
        });
      } else if (seen.has(label)) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'label'],
          message: v.optionDuplicate,
        });
      }
      seen.add(label);
    });
  });

export const surveyFormSchema = z.object({
  title: title(v.titleRequired),
  description: z.string().max(2000),
  questions: z.array(surveyQuestionSchema).min(1, v.noQuestions),
});
export type SurveyFormValues = z.infer<typeof surveyFormSchema>;
export type SurveyQuestionValues = SurveyFormValues['questions'][number];

export const isChoiceKind = (kind: SurveyQuestionKind) => CHOICE_KINDS.includes(kind);

export function newQuestion(): SurveyQuestionValues {
  return {
    questionId: null,
    kind: 'single',
    prompt: '',
    isRequired: true,
    options: [
      {optionId: null, label: ''},
      {optionId: null, label: ''},
    ],
    maxLength: '',
  };
}

/** A question switched to another kind: text has no options, choices need two. */
export function withKind(
  question: SurveyQuestionValues,
  kind: SurveyQuestionKind,
): SurveyQuestionValues {
  if (kind === 'text') return {...question, kind, options: []};
  const options =
    question.options.length >= 2
      ? question.options
      : [...question.options, ...newQuestion().options].slice(0, 2);
  return {...question, kind, options, maxLength: ''};
}

export function toSurveyFormValues(lesson: CatalogLesson): SurveyFormValues {
  return {
    title: lesson.title,
    description: lesson.survey?.description ?? '',
    questions: (lesson.survey?.questions ?? []).map(question => ({
      questionId: question.id,
      kind: question.kind,
      prompt: question.prompt,
      isRequired: question.is_required,
      options: question.options.map(option => ({optionId: option.id, label: option.label})),
      maxLength: question.max_length === null ? '' : String(question.max_length),
    })),
  };
}

export function toSurveyInput(values: SurveyFormValues): SurveyInput {
  return {
    description: values.description.trim(),
    questions: values.questions.map(question => ({
      id: question.questionId,
      kind: question.kind,
      prompt: question.prompt.trim(),
      is_required: question.isRequired,
      options: isChoiceKind(question.kind)
        ? question.options.map(option => ({id: option.optionId, label: option.label.trim()}))
        : [],
      max_length:
        question.kind === 'text' && question.maxLength.trim() ? Number(question.maxLength) : null,
    })),
  };
}
