import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Slider} from '@astryxdesign/core/Slider';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Controller, useWatch, type Control} from 'react-hook-form';
import {content} from '@/content/vi';
import {formatNumber} from '@/lib/format/number';
import {AppIcon} from '@/shared/components';
import {FormRadioListField, FormTextField, type ChoiceOption} from '@/shared/components/form';
import {ALIGN_OPTIONS, COLOR_OPTIONS} from '../config/templateOptions';
import type {TemplateFormValues} from '../model/schemas';
import {
  FONT_SIZE_LIMITS,
  type CertificateFieldKey,
  type TextAlign,
  type TextColor,
} from '../model/types';

const copy = content.certificates.editor;
const percent = (value: number) => copy.percent(formatNumber(value));

export interface TemplateFieldCardProps {
  control: Control<TemplateFormValues>;
  field: CertificateFieldKey;
  isDisabled: boolean;
  /** Completion date only: how the date is printed. */
  dateFormatOptions?: ChoiceOption[];
}

/**
 * Settings of one variable on the certificate: position, size, weight, alignment, color. The
 * employee code also has an on/off switch and the words printed before it.
 */
export function TemplateFieldCard({
  control,
  field: key,
  isDisabled: isCardDisabled,
  dateFormatOptions,
}: TemplateFieldCardProps) {
  const isCode = key === 'employee_code';
  const isShown = useWatch({control, name: 'employee_code.is_shown'});
  // A switched-off code keeps its settings, greyed out, for when it is switched back on.
  const isDisabled = isCardDisabled || (isCode && !isShown);

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={3} weight="semibold">
            {copy.fields[key]}
          </Heading>
          <Text type="supporting" color="secondary">
            {copy.fieldHints[key]}
          </Text>
        </VStack>

        {isCode && (
          <>
            <Controller
              control={control}
              name="employee_code.is_shown"
              render={({field}) => (
                <Switch
                  label={copy.isShown}
                  value={field.value}
                  onChange={checked => field.onChange(checked)}
                  isDisabled={isCardDisabled}
                />
              )}
            />
            <FormTextField
              control={control}
              name="employee_code.prefix"
              label={copy.prefix}
              description={copy.prefixHint}
              autoComplete="off"
              isDisabled={isDisabled}
            />
          </>
        )}

        {(['x', 'y'] as const).map(axis => (
          <Controller
            key={axis}
            control={control}
            name={`${key}.${axis}`}
            render={({field}) => (
              <Slider
                label={copy[axis]}
                value={field.value}
                onChange={(value: number) => field.onChange(value)}
                min={0}
                max={100}
                step={0.5}
                formatValue={percent}
                valueDisplay="text"
                isDisabled={isDisabled}
              />
            )}
          />
        ))}

        <HStack gap={4} vAlign="end" wrap="wrap">
          <Controller
            control={control}
            name={`${key}.font_size`}
            render={({field}) => (
              <NumberInput
                label={copy.fontSize}
                value={field.value}
                onChange={field.onChange}
                min={FONT_SIZE_LIMITS.min}
                max={FONT_SIZE_LIMITS.max}
                units={copy.fontSizeUnit}
                width={140}
                isDisabled={isDisabled}
              />
            )}
          />
          <Controller
            control={control}
            name={`${key}.is_bold`}
            render={({field}) => (
              <Switch
                label={copy.isBold}
                value={field.value}
                onChange={checked => field.onChange(checked)}
                isDisabled={isDisabled}
              />
            )}
          />
        </HStack>

        <Controller
          control={control}
          name={`${key}.align`}
          render={({field}) => (
            <VStack gap={1.5}>
              <Text type="label">{copy.align}</Text>
              <SegmentedControl
                label={copy.align}
                value={field.value}
                onChange={value => field.onChange(value as TextAlign)}
                isDisabled={isDisabled}
              >
                {ALIGN_OPTIONS.map(option => (
                  <SegmentedControlItem
                    key={option.value}
                    value={option.value}
                    label={option.label}
                    icon={<AppIcon icon={option.icon} />}
                    isLabelHidden
                  />
                ))}
              </SegmentedControl>
            </VStack>
          )}
        />

        <Controller
          control={control}
          name={`${key}.color`}
          render={({field}) => (
            <VStack gap={1.5}>
              <Text type="label">{copy.color}</Text>
              <SegmentedControl
                label={copy.color}
                value={field.value}
                onChange={value => field.onChange(value as TextColor)}
                isDisabled={isDisabled}
              >
                {COLOR_OPTIONS.map(option => (
                  <SegmentedControlItem
                    key={option.value}
                    value={option.value}
                    label={option.label}
                  />
                ))}
              </SegmentedControl>
            </VStack>
          )}
        />

        {dateFormatOptions && (
          <FormRadioListField
            control={control}
            name="completion_date.format"
            label={copy.dateFormat}
            options={dateFormatOptions}
            isDisabled={isDisabled}
          />
        )}
      </VStack>
    </Card>
  );
}
