import {describe, expect, it} from 'vitest';
import {content} from '@/content/vi';
import {newQuestion, surveyFormSchema, toSurveyInput, withKind} from './schemas';

const v = content.catalog.survey.validation;

const issues = (values: unknown) => {
  const result = surveyFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('survey form', () => {
  it('needs a title and at least one question', () => {
    expect(issues({title: ' ', description: '', questions: []})).toEqual([
      `title: ${v.titleRequired}`,
      `questions: ${v.noQuestions}`,
    ]);
  });

  it('checks prompts, options and the text limit', () => {
    const choice = {...newQuestion(), prompt: 'Bạn thấy sao?'};
    choice.options = [
      {optionId: null, label: 'Tốt'},
      {optionId: null, label: ' tốt '},
      {optionId: null, label: ''},
    ];
    const text = {...withKind(newQuestion(), 'text'), maxLength: '0'};
    expect(issues({title: 'Khảo sát', description: '', questions: [choice, text]})).toEqual([
      `questions.0.options.1.label: ${v.optionDuplicate}`,
      `questions.0.options.2.label: ${v.optionRequired}`,
      `questions.1.prompt: ${v.promptRequired}`,
      `questions.1.maxLength: ${v.maxLength}`,
    ]);
  });

  it('switches kinds and builds the API payload', () => {
    const text = withKind({...newQuestion(), prompt: ' Góp ý? '}, 'text');
    expect(text.options).toEqual([]);
    const back = withKind(text, 'multiple');
    expect(back.options).toHaveLength(2);
    expect(
      toSurveyInput({
        title: 'K',
        description: ' Lời dẫn ',
        questions: [{...text, maxLength: '300'}],
      }),
    ).toEqual({
      description: 'Lời dẫn',
      questions: [
        {id: null, kind: 'text', prompt: 'Góp ý?', is_required: true, options: [], max_length: 300},
      ],
    });
  });
});
