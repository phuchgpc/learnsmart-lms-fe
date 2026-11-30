import type {SurveyQuestion, SurveyQuestionKind} from '@/features/learner/model/types';
import type {LessonRecord} from '../data/records';
import {newId} from '../db';
import {apiError, validationError} from './http';

/**
 * Survey content sent by the catalog API (proposed §3.6). New questions and options come with
 * `id: null` and get one here. Once learners answered, only wording may change: same
 * questions, same kinds, same options.
 */

type Survey = NonNullable<LessonRecord['survey']>;

const KINDS: readonly SurveyQuestionKind[] = ['text', 'single', 'multiple'];
export const SURVEY_LIMITS = {prompt: 500, option: 200, maxLength: 5000} as const;

interface RawOption {
  id?: unknown;
  label?: unknown;
}

interface RawQuestion {
  id?: unknown;
  kind?: unknown;
  prompt?: unknown;
  is_required?: unknown;
  options?: unknown;
  max_length?: unknown;
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');

/** The survey to save, or the error response. */
export function readSurvey(
  raw: unknown,
  existing: Survey | undefined,
  isLocked: boolean,
): {survey: Survey; error?: never} | {survey?: never; error: Response} {
  const input = (raw ?? {}) as {description?: unknown; questions?: unknown};
  if (!Array.isArray(input.questions)) {
    return {error: validationError({questions: ['Danh sách câu hỏi không hợp lệ.']})};
  }
  const known = new Map((existing?.questions ?? []).map(question => [question.id, question]));
  const problems: string[] = [];
  const seen = new Set<string>();

  const questions = (input.questions as RawQuestion[]).map((rawQuestion, index): SurveyQuestion => {
    const label = `Câu ${index + 1}`;
    const kind = KINDS.includes(rawQuestion.kind as SurveyQuestionKind)
      ? (rawQuestion.kind as SurveyQuestionKind)
      : null;
    const previous = typeof rawQuestion.id === 'string' ? known.get(rawQuestion.id) : undefined;
    if (rawQuestion.id !== null && !previous) problems.push(`${label}: không thuộc khảo sát này.`);
    if (previous && seen.has(previous.id)) problems.push(`${label}: trùng câu hỏi.`);
    if (previous) seen.add(previous.id);
    if (!kind) problems.push(`${label}: loại câu hỏi không hợp lệ.`);

    const prompt = text(rawQuestion.prompt);
    if (!prompt) problems.push(`${label}: chưa có nội dung câu hỏi.`);
    if (prompt.length > SURVEY_LIMITS.prompt) problems.push(`${label}: câu hỏi quá dài.`);

    const knownOptions = new Map((previous?.options ?? []).map(option => [option.id, option]));
    const rawOptions = Array.isArray(rawQuestion.options)
      ? (rawQuestion.options as RawOption[])
      : [];
    const options = rawOptions.map(option => {
      const id = typeof option.id === 'string' && knownOptions.has(option.id) ? option.id : null;
      if (option.id !== null && !id) problems.push(`${label}: có lựa chọn không thuộc câu hỏi.`);
      return {id: id ?? newId('o'), label: text(option.label)};
    });
    if (kind === 'text' && options.length > 0) {
      problems.push(`${label}: câu trả lời văn bản không có lựa chọn.`);
    }
    if (kind && kind !== 'text') {
      if (options.length < 2) problems.push(`${label}: cần ít nhất hai lựa chọn.`);
      if (options.some(option => !option.label)) problems.push(`${label}: có lựa chọn để trống.`);
      if (options.some(option => option.label.length > SURVEY_LIMITS.option)) {
        problems.push(`${label}: có lựa chọn quá dài.`);
      }
      const labels = options.map(option => option.label.toLowerCase());
      if (new Set(labels).size !== labels.length)
        problems.push(`${label}: có lựa chọn trùng nhau.`);
    }

    const maxLength = rawQuestion.max_length;
    const isValidMax =
      maxLength === null ||
      maxLength === undefined ||
      (kind === 'text' &&
        Number.isInteger(maxLength) &&
        (maxLength as number) >= 1 &&
        (maxLength as number) <= SURVEY_LIMITS.maxLength);
    if (!isValidMax) problems.push(`${label}: giới hạn ký tự không hợp lệ.`);

    if (isLocked && previous) {
      const optionIds = rawOptions.map(option => (typeof option.id === 'string' ? option.id : ''));
      if (
        previous.kind !== kind ||
        !sameIds(
          optionIds,
          previous.options.map(option => option.id),
        )
      ) {
        problems.push(`${label}: đã có câu trả lời, không đổi loại hay thêm bớt lựa chọn.`);
      }
    }

    return {
      id: previous?.id ?? newId('q'),
      kind: kind ?? 'text',
      prompt,
      is_required: rawQuestion.is_required === true,
      options,
      max_length: kind === 'text' && typeof maxLength === 'number' ? maxLength : null,
    };
  });

  if (
    isLocked &&
    (questions.length !== (existing?.questions.length ?? 0) ||
      (input.questions as RawQuestion[]).some(question => question.id === null))
  ) {
    return {
      error: apiError(
        409,
        'survey_has_responses',
        'Khảo sát đã có câu trả lời: chỉ sửa được câu chữ, không thêm hay xoá câu hỏi.',
      ),
    };
  }
  if (problems.length) {
    const isLockProblem =
      isLocked && problems.some(problem => problem.includes('đã có câu trả lời'));
    return {
      error: isLockProblem
        ? apiError(
            409,
            'survey_has_responses',
            'Khảo sát đã có câu trả lời: chỉ sửa được câu chữ, không thêm hay xoá câu hỏi.',
          )
        : validationError({questions: problems}),
    };
  }
  return {survey: {description: text(input.description), questions}};
}
