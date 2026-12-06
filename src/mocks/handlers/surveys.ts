import {HttpResponse, http} from 'msw';
import {paths} from '@/app/router/paths';
import type {
  LessonSurveyAnswer,
  SurveyAnswer,
  SurveyQuestion,
  SurveySubmitResult,
} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {commit, db} from '../db';
import {apiError, apiPath, nowIso, permissionDenied, readJson} from '../lib/http';
import {appUrl, sendMail} from '../lib/emailLinks';
import {
  ensureLessonProgress,
  findVisibleLesson,
  isLearner,
  lessonLockedResponse,
  syncCertificate,
} from '../lib/learning';
import {withUser} from '../lib/session';

/**
 * Phase 3 (proposed API, docs/phase3-api-de-xuat.md): a learner submits a survey lesson once.
 * The lesson completes and the learner gets a copy of the answers by email (SAD 1.1).
 */

type FieldErrors = Record<string, string[]>;

/** Checks every question; returns one clean answer per question, or errors by question id. */
function readAnswers(questions: SurveyQuestion[], submitted: unknown) {
  const list = Array.isArray(submitted) ? (submitted as Partial<LessonSurveyAnswer>[]) : [];
  const errors: FieldErrors = {};
  const answers: SurveyAnswer[] = questions.map(question => {
    const raw = list.find(answer => answer?.question_id === question.id);
    if (question.kind === 'text') {
      const text = typeof raw?.text === 'string' ? raw.text.trim() : '';
      if (question.is_required && !text) errors[question.id] = ['Vui lòng trả lời câu hỏi này.'];
      else if (question.max_length && text.length > question.max_length) {
        errors[question.id] = [`Tối đa ${question.max_length} ký tự.`];
      }
      return {question_id: question.id, text: text || null, option_ids: []};
    }

    const ids = Array.isArray(raw?.choice_ids) ? raw.choice_ids.map(String) : [];
    const known = new Set(question.options.map(option => option.id));
    if (ids.some(id => !known.has(id))) errors[question.id] = ['Lựa chọn không hợp lệ.'];
    else if (question.kind === 'single' && ids.length > 1) {
      errors[question.id] = ['Chỉ chọn một đáp án.'];
    } else if (question.is_required && ids.length === 0) {
      errors[question.id] = [
        question.kind === 'single'
          ? 'Vui lòng chọn một đáp án.'
          : 'Vui lòng chọn ít nhất một đáp án.',
      ];
    }
    return {question_id: question.id, text: null, option_ids: [...new Set(ids)]};
  });
  return {answers, errors};
}

/** The plain-text copy mailed to the learner. */
function answersText(questions: SurveyQuestion[], answers: SurveyAnswer[]): string {
  return questions
    .map((question, index) => {
      const answer = answers.find(item => item.question_id === question.id);
      const value =
        question.kind === 'text'
          ? (answer?.text ?? '—')
          : question.options
              .filter(option => answer?.option_ids.includes(option.id))
              .map(option => option.label)
              .join(', ') || '—';
      return `${index + 1}. ${question.prompt}\n   ${value}`;
    })
    .join('\n');
}

export const surveyHandlers = [
  http.post(
    apiPath(endpoints.lessonSurvey(':lessonId')),
    withUser<{lessonId: string}>(async ({params, request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const found = findVisibleLesson(user, params.lessonId);
      if (!found) return apiError(404, 'lesson_not_found', 'Không tìm thấy bài học.');
      const locked = lessonLockedResponse(user, found);
      if (locked) return locked;
      const survey = found.lesson.survey;
      if (!survey) return apiError(400, 'lesson_not_survey', 'Bài học này không phải khảo sát.');
      const isSubmitted = db.surveyResponses.some(
        response => response.user_id === user.id && response.lesson_id === found.lesson.id,
      );
      if (isSubmitted) {
        return apiError(409, 'survey_already_submitted', 'Bạn đã gửi khảo sát này rồi.');
      }

      const body = await readJson<{answers: LessonSurveyAnswer[]}>(request);
      const {answers, errors} = readAnswers(survey.questions, body.answers);
      if (Object.keys(errors).length) {
        return apiError(400, 'invalid_answers', 'Câu trả lời không hợp lệ.', errors);
      }

      const submittedAt = nowIso();
      db.surveyResponses.push({
        user_id: user.id,
        lesson_id: found.lesson.id,
        submitted_at: submittedAt,
        answers,
      });
      const progress = ensureLessonProgress(user.id, found.lesson.id);
      Object.assign(progress, {status: 'completed', percent: 100, updated_at: submittedAt});
      syncCertificate(user.id, found.course.id);
      commit();

      sendMail({
        to: user.email,
        subject: `Câu trả lời khảo sát: ${found.lesson.title}`,
        body: answersText(survey.questions, answers),
        link: appUrl(paths.lesson(found.course.id, found.lesson.id)),
      });

      const result: SurveySubmitResult = {
        submitted_at: submittedAt,
        answers: answers.map(answer => ({
          question_id: answer.question_id,
          text: answer.text ?? '',
          choice_ids: answer.option_ids,
        })),
      };
      return HttpResponse.json(result, {status: 201});
    }),
  ),
];
