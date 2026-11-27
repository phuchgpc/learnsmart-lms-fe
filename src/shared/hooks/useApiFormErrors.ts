import {useCallback, useState} from 'react';
import type {FieldValues, Path, UseFormSetError} from 'react-hook-form';
import {content} from '@/content/vi';
import {isApiError, NetworkError} from '@/lib/api/errors';

export interface ApiFormErrorOptions<T extends FieldValues> {
  /** Fields that can receive server-side errors. */
  fields: readonly Path<T>[];
  /** Form field → API field name (`errors` key), when they differ. */
  fieldMap?: Partial<Record<Path<T>, string>>;
  /** Business error code → the field it belongs to (e.g. invalid_old_password → currentPassword). */
  codeFields?: Readonly<Record<string, Path<T>>>;
  /** Error code → message to show instead of the server's (e.g. untranslated OAuth errors). */
  codeMessages?: Readonly<Record<string, string>>;
}

/**
 * Maps a failed submit onto a react-hook-form (integration doc §9): `errors` of a
 * validation_error go to their inputs, codes tied to a field go there, anything else
 * becomes one form-level message. 429 adds the wait time when the server sends Retry-After.
 */
export function useApiFormErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  {fields, fieldMap, codeFields, codeMessages}: ApiFormErrorOptions<T>,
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

      const message = codeMessages?.[error.code] ?? error.message;

      const codeField = codeFields?.[error.code];
      if (codeField) {
        setError(codeField, {type: 'server', message}, {shouldFocus: true});
        return;
      }

      let hasFieldError = false;
      for (const name of fields) {
        const fieldMessage = error.fields[fieldMap?.[name] ?? name];
        if (fieldMessage) {
          setError(name, {type: 'server', message: fieldMessage}, {shouldFocus: !hasFieldError});
          hasFieldError = true;
        }
      }
      if (hasFieldError) return;

      const wait =
        error.status === 429 && error.retryAfter
          ? ` ${content.errors.retryIn(Math.ceil(error.retryAfter / 60))}`
          : '';
      setFormError(`${message}${wait}`);
    },
    [setError, fields, fieldMap, codeFields, codeMessages],
  );

  const clearFormError = useCallback(() => setFormError(null), []);

  return {formError, handleError, clearFormError};
}
