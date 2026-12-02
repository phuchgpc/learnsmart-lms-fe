import {describe, expect, it} from 'vitest';
import {
  lessonAnswerText,
  surveyDefaults,
  surveyFieldMap,
  surveySchema,
  toSurveyAnswers,
} from './survey';
import type {LessonSurveyQuestion} from './types';

const questions: LessonSurveyQuestion[] = [
  {
    id: 'rating',
    kind: 'single',
    text: 'Đánh giá?',
    is_required: true,
    order: 1,
    choices: [
      {id: 'r1', text: 'Tốt'},
      {id: 'r2', text: 'Chưa tốt'},
    ],
  },
  {
    id: 'parts',
    kind: 'multi',
    text: 'Phần nào?',
    is_required: false,
    order: 2,
    choices: [
      {id: 'p1', text: 'A'},
      {id: 'p2', text: 'B'},
    ],
  },
  {id: 'note', kind: 'text', text: 'Góp ý?', is_required: true, order: 3, choices: []},
];

const messages = {
  required: 'required',
  chooseOne: 'chooseOne',
  chooseAny: 'chooseAny',
  tooLong: (max: number) => `max ${max}`,
};

describe('survey form helpers', () => {
  it('starts empty and names fields by position', () => {
    expect(surveyDefaults(questions)).toEqual({q0: '', q1: [], q2: ''});
    expect(surveyFieldMap(questions)).toEqual({q0: 'rating', q1: 'parts', q2: 'note'});
  });

  it('requires required questions only', () => {
    const schema = surveySchema(questions, messages);
    const result = schema.safeParse({q0: '', q1: [], q2: '  '});
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map(issue => issue.path[0]).sort();
    expect(paths).toEqual(['q0', 'q2']);
    expect(schema.safeParse({q0: 'r1', q1: [], q2: 'Hay'}).success).toBe(true);
  });

  it('caps a text answer at the backend limit', () => {
    const schema = surveySchema(questions, messages);
    const result = schema.safeParse({q0: 'r1', q1: [], q2: 'x'.repeat(5001)});
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('max 5000');
  });

  it('builds the request body with choice_ids and leaves skipped optional answers out', () => {
    expect(toSurveyAnswers(questions, {q0: 'r1', q1: [], q2: '  Rất bổ ích '})).toEqual([
      {question_id: 'rating', choice_ids: ['r1']},
      {question_id: 'note', text: 'Rất bổ ích'},
    ]);
    expect(toSurveyAnswers(questions, {q0: 'r2', q1: ['p1', 'p2'], q2: ''})).toEqual([
      {question_id: 'rating', choice_ids: ['r2']},
      {question_id: 'parts', choice_ids: ['p1', 'p2']},
    ]);
  });

  it('shows submitted answers as text', () => {
    const answers = [
      {question_id: 'parts', choice_ids: ['p1', 'p2']},
      {question_id: 'note', text: 'Hay'},
    ];
    expect(lessonAnswerText(questions[1]!, answers)).toBe('A, B');
    expect(lessonAnswerText(questions[2]!, answers)).toBe('Hay');
    expect(lessonAnswerText(questions[0]!, answers)).toBeNull();
  });
});
