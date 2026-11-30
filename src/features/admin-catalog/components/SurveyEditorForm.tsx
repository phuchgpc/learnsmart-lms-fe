import {useId} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {Plus} from 'lucide-react';
import {useFieldArray, useForm, useWatch} from 'react-hook-form';
import type {SurveyQuestionKind} from '@/features/learner/model/types';
import {content} from '@/content/vi';
import {AppIcon, SectionHeader} from '@/shared/components';
import {FormErrorBanner, FormTextAreaField, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {
  newQuestion,
  surveyFormSchema,
  toSurveyFormValues,
  withKind,
  type SurveyFormValues,
} from '../model/schemas';
import type {CatalogLesson} from '../model/types';
import {SurveyQuestionCard} from './SurveyQuestionCard';

const FIELDS = ['title', 'questions'] as const;
const copy = content.catalog.survey;

export interface SurveyEditorFormProps {
  lesson: CatalogLesson;
  /** Saves and returns the lesson as stored (new questions get their ids). */
  onSave: (values: SurveyFormValues) => Promise<CatalogLesson>;
}

/**
 * Title, intro and questions of a survey lesson. Once learners answered, questions can be
 * reworded and reordered but not added, removed or changed in kind (the API refuses it too).
 * Mount one per lesson (key by id): later refetches do not overwrite what is being typed.
 */
export function SurveyEditorForm({lesson, onSave}: SurveyEditorFormProps) {
  const settingsId = useId();
  const questionsId = useId();
  const responseCount = lesson.survey?.response_count ?? 0;
  const isLocked = responseCount > 0;
  const form = useForm<SurveyFormValues>({
    resolver: zodResolver(surveyFormSchema),
    defaultValues: toSurveyFormValues(lesson),
  });
  const questions = useFieldArray({control: form.control, name: 'questions'});
  const kinds = useWatch({control: form.control, name: 'questions'}).map(question => question.kind);
  const questionsError = form.formState.errors.questions;
  const questionsMessage = questionsError?.root?.message ?? questionsError?.message;

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const saved = await onSave(values);
      form.reset(toSurveyFormValues(saved));
    },
    {fields: FIELDS},
  );

  const changeKind = (index: number, kind: SurveyQuestionKind) => {
    questions.update(index, withKind(form.getValues(`questions.${index}`), kind));
  };
  const move = (index: number, offset: -1 | 1) => questions.move(index, index + offset);
  const {isDirty} = form.formState;

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={8}>
        {isLocked && (
          <Banner
            status="warning"
            title={copy.locked.title(responseCount)}
            description={copy.locked.description}
            collapsible={false}
          />
        )}
        <FormErrorBanner message={formError} />

        <VStack as="section" gap={4} aria-labelledby={settingsId}>
          <SectionHeader id={settingsId} title={copy.settingsTitle} />
          <FormTextField control={form.control} name="title" label={copy.title} />
          <FormTextAreaField
            control={form.control}
            name="description"
            label={copy.description}
            description={copy.descriptionHint}
            rows={3}
          />
        </VStack>

        <VStack as="section" gap={4} aria-labelledby={questionsId}>
          <SectionHeader
            id={questionsId}
            title={copy.questionsTitle}
            description={copy.questionsDescription}
          />
          {questions.fields.length === 0 && <Text color="secondary">{copy.emptyQuestions}</Text>}
          {questions.fields.map((question, index) => (
            <SurveyQuestionCard
              key={question.id}
              control={form.control}
              index={index}
              count={questions.fields.length}
              kind={kinds[index] ?? question.kind}
              isLocked={isLocked}
              onKindChange={changeKind}
              onMove={move}
              onRemove={questions.remove}
            />
          ))}
          {questionsMessage && (
            <Text type="supporting" className="text-error">
              {questionsMessage}
            </Text>
          )}
          {!isLocked && (
            <HStack>
              <Button
                variant="secondary"
                label={copy.addQuestion}
                icon={<AppIcon icon={Plus} />}
                onClick={() => questions.append(newQuestion())}
              />
            </HStack>
          )}
        </VStack>

        <HStack gap={2} wrap="wrap">
          <Button
            type="submit"
            variant="primary"
            label={copy.save}
            isLoading={isSubmitting}
            isDisabled={!isDirty}
          />
          {isDirty && <Button variant="ghost" label={copy.discard} onClick={() => form.reset()} />}
        </HStack>
      </VStack>
    </form>
  );
}
