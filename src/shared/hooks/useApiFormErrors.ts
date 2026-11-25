import {useCallback, useState} from 'react';
import type {FieldValues, Path, UseFormSetError} from 'react-hook-form';
import {content} from '@/content/vi';
import {isApiError, NetworkError} from '@/lib/api/errors';

/**
 * Maps a failed submit onto a react-hook-form: field errors from the API's `fields`
 * go to their inputs; anything else becomes a form-level message.
 */
export function useApiFormErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fieldNames: readonly Path<T>[],
) {
  const [formError, setFormError] = useState<string | null>(null);

  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof NetworkError) {
        setFormError(content.errors.network.description);
        return;
      }
      if (!isApiError(error)) {
        setFormError(content.errors.generic.description);
        return;
      }
      let hasFieldError = false;
      for (const name of fieldNames) {
        const message = error.fields[name];
        if (message) {
          setError(name, {type: 'server', message});
          hasFieldError = true;
        }
      }
      if (!hasFieldError) setFormError(error.message);
    },
    [setError, fieldNames],
  );

  const clearFormError = useCallback(() => setFormError(null), []);

  return {formError, handleError, clearFormError};
}
