import {describe, expect, it} from 'vitest';
import {answerText, surveyDefaults, surveyFieldMap, surveySchema, toSurveyAnswers} from './survey';
import type {SurveyQuestion} from './types';

const questions: SurveyQuestion[] = [
  {
    id: 'rating',
    kind: 'single',
    prompt: 'Đánh giá?',
    is_required: true,
    options: [
      {id: 'r1', label: 'Tốt'},
      {id: 'r2', label: 'Chưa tốt'},
    ],
    max_length: null,
  },
  {
    id: 'parts',
    kind: 'multiple',
    prompt: 'Phần nào?',
    is_required: false,
    options: [
      {id: 'p1', label: 'A'},
      {id: 'p2', label: 'B'},
    ],
    max_length: null,
  },
  {id: 'note', kind: 'text', prompt: 'Góp ý?', is_required: true, options: [], max_length: 10},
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

  it('validates required answers and text length like the server', () => {
    const schema = surveySchema(questions, messages);
    const empty = schema.safeParse(surveyDefaults(questions));
    expect(empty.success).toBe(false);
    expect(empty.error?.issues.map(issue => [issue.path[0], issue.message])).toEqual([
      ['q0', 'chooseOne'],
      ['q2', 'required'],
    ]);
    expect(schema.safeParse({q0: 'r1', q1: [], q2: '  ' + 'x'.repeat(11)}).success).toBe(false);
    expect(schema.safeParse({q0: 'r1', q1: [], q2: ' ok '}).success).toBe(true);
  });

  it('converts form values to API answers and back to readable text', () => {
    const answers = toSurveyAnswers(questions, {q0: 'r2', q1: ['p1', 'p2'], q2: ' Rất hay '});
    expect(answers).toEqual([
      {question_id: 'rating', text: null, option_ids: ['r2']},
      {question_id: 'parts', text: null, option_ids: ['p1', 'p2']},
      {question_id: 'note', text: 'Rất hay', option_ids: []},
    ]);
    expect(questions.map(question => answerText(question, answers))).toEqual([
      'Chưa tốt',
      'A, B',
      'Rất hay',
    ]);
    expect(answerText(questions[1]!, toSurveyAnswers(questions, {q0: '', q1: [], q2: ''}))).toBe(
      null,
    );
  });
});
