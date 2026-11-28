import {TextArea, type TextAreaProps} from '@astryxdesign/core/TextArea';
import {TextInput, type TextInputProps} from '@astryxdesign/core/TextInput';
import {Controller, type Control, type FieldValues, type Path} from 'react-hook-form';
import {toFieldStatus} from './fieldStatus';
import {PasswordInput, type PasswordInputProps} from './PasswordInput';

type BoundProps = 'value' | 'onChange' | 'status' | 'htmlName' | 'ref';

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
