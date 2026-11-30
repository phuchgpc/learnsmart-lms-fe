import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Selector} from '@astryxdesign/core/Selector';
import {StackItem} from '@astryxdesign/core/Stack';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowDown, ArrowUp, Plus, Trash2, X} from 'lucide-react';
import {Controller, useFieldArray, useFormState, type Control} from 'react-hook-form';
import type {SurveyQuestionKind} from '@/features/learner/model/types';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {FormTextField} from '@/shared/components/form';
import {isChoiceKind, type SurveyFormValues} from '../model/schemas';

const copy = content.catalog.survey;
const KIND_OPTIONS = (['single', 'multiple', 'text'] as const).map(kind => ({
  value: kind,
  label: copy.kinds[kind],
}));

export interface SurveyQuestionCardProps {
  control: Control<SurveyFormValues>;
  index: number;
  count: number;
  kind: SurveyQuestionKind;
  /** Learners answered: only wording may change. */
  isLocked: boolean;
  onKindChange: (index: number, kind: SurveyQuestionKind) => void;
  onMove: (index: number, offset: -1 | 1) => void;
  onRemove: (index: number) => void;
}

/** One question of the survey editor: prompt, kind, required, choices or a length limit. */
export function SurveyQuestionCard({
  control,
  index,
  count,
  kind,
  isLocked,
  onKindChange,
  onMove,
  onRemove,
}: SurveyQuestionCardProps) {
  const number = index + 1;
  const options = useFieldArray({control, name: `questions.${index}.options`});
  const {errors} = useFormState({control, name: `questions.${index}.options`});
  const optionErrors = errors.questions?.[index]?.options;
  const optionsMessage = optionErrors?.root?.message ?? optionErrors?.message;

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <HStack gap={2} hAlign="between" vAlign="center">
          <Heading level={3} weight="semibold">
            {copy.questionHeading(number)}
          </Heading>
          <HStack gap={1}>
            <IconButton
              variant="ghost"
              size="sm"
              label={copy.moveUp(number)}
              icon={<AppIcon icon={ArrowUp} />}
              isDisabled={index === 0}
              onClick={() => onMove(index, -1)}
            />
            <IconButton
              variant="ghost"
              size="sm"
              label={copy.moveDown(number)}
              icon={<AppIcon icon={ArrowDown} />}
              isDisabled={index === count - 1}
              onClick={() => onMove(index, 1)}
            />
            {!isLocked && (
              <IconButton
                variant="ghost"
                size="sm"
                label={copy.removeQuestion(number)}
                icon={<AppIcon icon={Trash2} />}
                onClick={() => onRemove(index)}
              />
            )}
          </HStack>
        </HStack>

        <FormTextField control={control} name={`questions.${index}.prompt`} label={copy.prompt} />

        <HStack gap={4} wrap="wrap" vAlign="end">
          <Selector
            label={copy.kind}
            options={KIND_OPTIONS}
            value={kind}
            onChange={value => value && onKindChange(index, value as SurveyQuestionKind)}
            isDisabled={isLocked}
            width={240}
          />
          <Controller
            control={control}
            name={`questions.${index}.isRequired`}
            render={({field}) => (
              <Switch label={copy.isRequired} value={field.value} onChange={field.onChange} />
            )}
          />
        </HStack>

        {isChoiceKind(kind) ? (
          <VStack gap={2}>
            <Text type="label">{copy.options}</Text>
            {options.fields.map((option, optionIndex) => (
              <HStack key={option.id} gap={2} vAlign="start">
                <StackItem className="min-w-0 flex-1">
                  <FormTextField
                    control={control}
                    name={`questions.${index}.options.${optionIndex}.label`}
                    label={copy.option(optionIndex + 1)}
                    isLabelHidden
                    placeholder={copy.option(optionIndex + 1)}
                  />
                </StackItem>
                {!isLocked && (
                  <IconButton
                    variant="ghost"
                    label={copy.removeOption(optionIndex + 1)}
                    icon={<AppIcon icon={X} />}
                    onClick={() => options.remove(optionIndex)}
                  />
                )}
              </HStack>
            ))}
            {optionsMessage && (
              <Text type="supporting" className="text-error">
                {optionsMessage}
              </Text>
            )}
            {!isLocked && (
              <HStack>
                <Button
                  variant="ghost"
                  label={copy.addOption}
                  icon={<AppIcon icon={Plus} />}
                  onClick={() => options.append({optionId: null, label: ''})}
                />
              </HStack>
            )}
          </VStack>
        ) : (
          <StackItem className="max-w-60">
            <FormTextField
              control={control}
              name={`questions.${index}.maxLength`}
              label={copy.maxLength}
              description={copy.maxLengthHint}
              inputMode="numeric"
            />
          </StackItem>
        )}
      </VStack>
    </Card>
  );
}
