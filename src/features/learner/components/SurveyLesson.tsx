import {useMemo} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {Send} from 'lucide-react';
import {useForm, type Resolver} from 'react-hook-form';
import {content} from '@/content/vi';
import {formatDateTime} from '@/lib/format/date';
import {AppIcon, ErrorState, LoadingState, StatusIcon} from '@/shared/components';
import {
  FormCheckboxListField,
  FormErrorBanner,
  FormRadioListField,
  FormTextAreaField,
} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useSubmitSurvey} from '../api/queries';
import {
  answerText,
  surveyDefaults,
  surveyField,
  surveyFieldMap,
  surveySchema,
  toSurveyAnswers,
  type SurveyValues,
} from '../model/survey';
import type {LessonDetail, LessonSurvey, SurveyQuestion, SurveyResponse} from '../model/types';

export interface SurveyLessonContentProps {
  lesson: LessonDetail | undefined;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Survey lesson (phase 3): the form, or the learner's answers once sent. */
export function SurveyLessonContent({lesson, isPending, error, onRetry}: SurveyLessonContentProps) {
  if (isPending) return <LoadingState />;
  if (error || !lesson?.survey)
    return <ErrorState error={error} headingLevel={2} onRetry={onRetry} />;
  return lesson.survey.response ? (
    <SurveySummary survey={lesson.survey} response={lesson.survey.response} />
  ) : (
    <SurveyForm key={lesson.id} lessonId={lesson.id} survey={lesson.survey} />
  );
}

function SurveyForm({lessonId, survey}: {lessonId: string; survey: LessonSurvey}) {
  const copy = content.learner.survey;
  const {questions} = survey;
  const submitSurvey = useSubmitSurvey(lessonId);

  const resolver = useMemo(
    () => zodResolver(surveySchema(questions, copy.validation)) as Resolver<SurveyValues>,
    [questions, copy.validation],
  );
  const form = useForm<SurveyValues>({resolver, defaultValues: surveyDefaults(questions)});
  const errorOptions = useMemo(
    () => ({
      fields: questions.map((_, index) => surveyField(index)),
      fieldMap: surveyFieldMap(questions),
    }),
    [questions],
  );
  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    values => submitSurvey.mutateAsync(toSurveyAnswers(questions, values)),
    errorOptions,
  );

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={8}>
        {survey.description && (
          <Text type="large" color="secondary" textWrap="pretty">
            {survey.description}
          </Text>
        )}
        <FormErrorBanner message={formError} />
        {questions.map((question, index) => (
          <VStack key={question.id} gap={2}>
            <Text type="label" color="secondary">
              {copy.question(index + 1, questions.length)}
            </Text>
            <QuestionField question={question} name={surveyField(index)} form={form} />
          </VStack>
        ))}
        <HStack>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            label={copy.submit}
            icon={<AppIcon icon={Send} />}
            isLoading={isSubmitting}
          />
        </HStack>
      </VStack>
    </form>
  );
}

interface QuestionFieldProps {
  question: SurveyQuestion;
  name: string;
  form: ReturnType<typeof useForm<SurveyValues>>;
}

function QuestionField({question, name, form}: QuestionFieldProps) {
  const common = {
    control: form.control,
    name,
    label: question.prompt,
    isRequired: question.is_required,
    isOptional: !question.is_required,
  };
  const options = question.options.map(option => ({value: option.id, label: option.label}));

  if (question.kind === 'single') return <FormRadioListField {...common} options={options} />;
  if (question.kind === 'multiple') return <FormCheckboxListField {...common} options={options} />;
  return (
    <FormTextAreaField
      {...common}
      rows={4}
      maxLength={question.max_length ?? undefined}
      placeholder={content.learner.survey.textPlaceholder}
    />
  );
}

function SurveySummary({survey, response}: {survey: LessonSurvey; response: SurveyResponse}) {
  const copy = content.learner.survey;
  return (
    <VStack gap={8}>
      <HStack gap={3} vAlign="start">
        <StatusIcon status="completed" />
        <VStack gap={1}>
          <Heading level={2}>{copy.submittedTitle}</Heading>
          <Text color="secondary">{copy.submittedAt(formatDateTime(response.submitted_at))}</Text>
        </VStack>
      </HStack>
      <VStack gap={4}>
        <Heading level={3}>{copy.yourAnswers}</Heading>
        <VStack as="ol" gap={5}>
          {survey.questions.map((question, index) => {
            const answer = answerText(question, response.answers);
            return (
              <VStack as="li" key={question.id} gap={1}>
                <Text weight="semibold">
                  {index + 1}. {question.prompt}
                </Text>
                <Text color={answer ? 'primary' : 'secondary'} textWrap="pretty">
                  {answer ?? copy.noAnswer}
                </Text>
              </VStack>
            );
          })}
        </VStack>
      </VStack>
    </VStack>
  );
}
