import type {FieldValues, UseFormReturn} from 'react-hook-form';
import {useApiFormErrors, type ApiFormErrorOptions} from './useApiFormErrors';

export interface FormSubmitOptions<T extends FieldValues> extends ApiFormErrorOptions<T> {
  /** Clear the inputs after a successful submit (e.g. change password). */
  resetOnSuccess?: boolean;
}

/**
 * Standard submit for API-backed forms: validates, calls `onSubmit`, maps API errors to
 * fields or a single form-level message. `onSubmit` may rethrow to surface an error here.
 */
export function useFormSubmit<T extends FieldValues>(
  form: UseFormReturn<T>,
  onSubmit: (values: T) => Promise<unknown>,
  {resetOnSuccess = false, ...errorOptions}: FormSubmitOptions<T>,
) {
  const {formError, handleError, clearFormError} = useApiFormErrors(form.setError, errorOptions);

  const submit = form.handleSubmit(async values => {
    clearFormError();
    try {
      await onSubmit(values);
      if (resetOnSuccess) form.reset();
    } catch (error) {
      handleError(error);
    }
  });

  return {submit, formError, isSubmitting: form.formState.isSubmitting};
}
