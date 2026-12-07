import type {ReactNode} from 'react';
import {
  CheckboxList,
  CheckboxListItem,
  type CheckboxListProps,
} from '@astryxdesign/core/CheckboxList';
import {
  MultiSelector,
  type MultiSelectorOptionType,
  type MultiSelectorProps,
} from '@astryxdesign/core/MultiSelector';
import {RadioList, RadioListItem, type RadioListProps} from '@astryxdesign/core/RadioList';
import {Selector, type SelectorOptionType, type SelectorProps} from '@astryxdesign/core/Selector';
import {Switch, type SwitchProps} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextArea, type TextAreaProps} from '@astryxdesign/core/TextArea';
import {TextInput, type TextInputProps} from '@astryxdesign/core/TextInput';
import {
  Controller,
  type Control,
  type FieldError,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import {toFieldStatus} from './fieldStatus';
import {PasswordInput, type PasswordInputProps} from './PasswordInput';

type BoundProps = 'value' | 'onChange' | 'status' | 'htmlName' | 'ref';

/** The field's error, else an optional warning. */
function withWarning(error: FieldError | undefined, warning: string | undefined) {
  return (
    toFieldStatus(error) ?? (warning ? {type: 'warning' as const, message: warning} : undefined)
  );
}

interface FieldBinding<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
}

export type FormTextFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<TextInputProps, BoundProps>;

/** Astryx TextInput bound to react-hook-form (value, change, error status, focus on error). */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <TextInput
          {...inputProps}
          ref={field.ref}
          htmlName={field.name}
          value={field.value ?? ''}
          onChange={field.onChange}
          status={toFieldStatus(fieldState.error)}
        />
      )}
    />
  );
}

export type FormPasswordFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<PasswordInputProps, BoundProps>;

/** PasswordInput bound to react-hook-form. */
export function FormPasswordField<T extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormPasswordFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <PasswordInput
          {...inputProps}
          ref={field.ref}
          htmlName={field.name}
          value={field.value ?? ''}
          onChange={field.onChange}
          status={toFieldStatus(fieldState.error)}
        />
      )}
    />
  );
}

export type FormTextAreaFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<TextAreaProps, BoundProps>;

/** Astryx TextArea bound to react-hook-form. */
export function FormTextAreaField<T extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormTextAreaFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <TextArea
          {...inputProps}
          ref={field.ref}
          htmlName={field.name}
          value={field.value ?? ''}
          onChange={field.onChange}
          status={toFieldStatus(fieldState.error)}
        />
      )}
    />
  );
}

export interface ChoiceOption {
  value: string;
  label: string;
  /** A line of explanation under the label (shown in full). */
  description?: string;
  /** Radio lists: before the control, e.g. an icon for the kind of thing chosen. */
  startContent?: ReactNode;
}

function choiceDescription(option: ChoiceOption) {
  return (
    option.description && (
      <Text type="supporting" color="secondary">
        {option.description}
      </Text>
    )
  );
}

export type FormRadioListFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<RadioListProps, BoundProps | 'children'> & {options: readonly ChoiceOption[]};

/** Astryx RadioList (one choice) bound to react-hook-form; the value is the option's value. */
export function FormRadioListField<T extends FieldValues>({
  control,
  name,
  options,
  ...listProps
}: FormRadioListFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <RadioList
          {...listProps}
          htmlName={field.name}
          value={field.value ?? ''}
          onChange={field.onChange}
          status={toFieldStatus(fieldState.error)}
        >
          {options.map(option => (
            <RadioListItem
              key={option.value}
              value={option.value}
              label={option.label}
              description={choiceDescription(option)}
              startContent={option.startContent}
              align="first-line"
            />
          ))}
        </RadioList>
      )}
    />
  );
}

export type FormCheckboxListFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<CheckboxListProps, BoundProps | 'children' | 'changeAction'> & {
    options: readonly ChoiceOption[];
    /** Shown when the field has no error (e.g. a side effect of the selection). */
    warning?: string;
  };

/** Astryx CheckboxList (several choices) bound to react-hook-form; the value is an array. */
export function FormCheckboxListField<T extends FieldValues>({
  control,
  name,
  options,
  warning,
  ...listProps
}: FormCheckboxListFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <CheckboxList
          {...listProps}
          value={field.value ?? []}
          onChange={field.onChange}
          status={withWarning(fieldState.error, warning)}
        >
          {options.map(option => (
            <CheckboxListItem
              key={option.value}
              value={option.value}
              label={option.label}
              description={choiceDescription(option)}
              align="first-line"
            />
          ))}
        </CheckboxList>
      )}
    />
  );
}

export type FormMultiSelectorFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<MultiSelectorProps, BoundProps | 'options' | 'changeAction'> & {
    options: MultiSelectorOptionType[];
    /** Shown when the field has no error (e.g. a side effect of the selection). */
    warning?: string;
  };

/** Astryx MultiSelector bound to react-hook-form; the value is an array of option values. */
export function FormMultiSelectorField<T extends FieldValues>({
  control,
  name,
  warning,
  ...selectorProps
}: FormMultiSelectorFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <MultiSelector
          {...selectorProps}
          htmlName={field.name}
          value={field.value ?? []}
          onChange={field.onChange}
          status={withWarning(fieldState.error, warning)}
        />
      )}
    />
  );
}

export type FormSelectorFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<SelectorProps, BoundProps | 'options' | 'changeAction' | 'hasClear'> & {
    options: SelectorOptionType[];
    /** Shown when the field has no error (e.g. a side effect of the selection). */
    warning?: string;
  };

/** Astryx Selector (one choice) bound to react-hook-form; the value is the option's value, '' = none. */
export function FormSelectorField<T extends FieldValues>({
  control,
  name,
  warning,
  ...selectorProps
}: FormSelectorFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field, fieldState}) => (
        <Selector
          {...selectorProps}
          htmlName={field.name}
          value={field.value || undefined}
          onChange={next => field.onChange(next ?? '')}
          status={withWarning(fieldState.error, warning)}
        />
      )}
    />
  );
}

export type FormSwitchFieldProps<T extends FieldValues> = FieldBinding<T> &
  Omit<SwitchProps, 'value' | 'onChange' | 'ref'>;

/** Astryx Switch bound to a boolean react-hook-form field. */
export function FormSwitchField<T extends FieldValues>({
  control,
  name,
  ...switchProps
}: FormSwitchFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field}) => (
        <Switch {...switchProps} value={Boolean(field.value)} onChange={field.onChange} />
      )}
    />
  );
}
